import { test, expect, Page } from "@playwright/test";
import { newUser, dismissOverlay, getDocData, listDocs, TestPage } from "./helpers";

async function openArena(p: Page, title: string) {
  await p.goto("?tab=pk_lobby&subtab=lobby");
  await p.waitForTimeout(2500);
  await dismissOverlay(p);
  const card = p.locator("div", { hasText: title }).filter({ has: p.getByRole("button", { name: /vào khán đài pk/i }) }).last();
  await card.getByRole("button", { name: /vào khán đài pk/i }).click();
  await p.waitForTimeout(2000);
}

/** side 0 = chủ kèo, 1 = đối thủ; bấm nút 1..n của hiệp s */
async function setShots(p: Page, set: number, side: 0 | 1, n: number) {
  for (let k = 1; k <= n; k++) {
    await p.getByRole("button", { name: String(k), exact: true }).nth(set * 2 + side).click();
    await p.waitForTimeout(100);
  }
}

async function sign(p: TestPage) {
  await dismissOverlay(p);
  await p.getByRole("button", { name: /ký xác nhận tỉ số/i }).click();
  await p.getByRole("button", { name: /đồng ý ký/i }).click();
  await p.waitForTimeout(3000);
}

async function createAndJoin(host: TestPage, guest: TestPage, title: string, opts: { team?: boolean; wager?: number }) {
  await host.goto("?tab=pk_lobby");
  await host.waitForTimeout(2000);
  await host.getByRole("button", { name: /đăng kèo pk/i }).first().click();
  const modal = host.locator(".fixed").last();
  if (opts.team) await modal.locator("select").first().selectOption("team_vs_team");
  await host.fill('input[placeholder="vd: Kèo giao lưu trà đá tối thứ 7"]', title);
  if (opts.wager) await host.fill('input[placeholder^="Nhập số điểm VSC"]', String(opts.wager));
  await host.getByRole("button", { name: /đăng kèo ngay/i }).click();
  await host.waitForTimeout(2500);

  await guest.goto("?tab=pk_lobby&subtab=lobby");
  await guest.waitForTimeout(2500);
  await dismissOverlay(guest);
  const gc = guest.locator("div", { hasText: title }).filter({ has: guest.getByRole("button", { name: /nhận kèo pk/i }) }).last();
  await gc.getByRole("button", { name: /nhận kèo pk/i }).click();
  await guest.getByRole("button", { name: /xác nhận gửi yêu cầu/i }).click();
  await guest.waitForTimeout(2000);

  await host.goto("?tab=pk_lobby&subtab=lobby");
  await host.waitForTimeout(2500);
  await dismissOverlay(host);
  const hc = host.locator("div", { hasText: title }).filter({ has: host.getByRole("button", { name: "Duyệt", exact: true }) }).last();
  await hc.getByRole("button", { name: "Duyệt", exact: true }).click();
  await host.waitForTimeout(2000);
}

async function play(host: TestPage, guest: TestPage, title: string, sets: [number, number][]) {
  await openArena(host, title);
  for (let s = 0; s < sets.length; s++) await setShots(host, s, 0, sets[s][0]);
  await host.waitForTimeout(1500);
  await openArena(guest, title);
  for (let s = 0; s < sets.length; s++) await setShots(guest, s, 1, sets[s][1]);
  await guest.waitForTimeout(1500);
  await openArena(host, title);
  await sign(host);
  await openArena(guest, title);
  await sign(guest);
}

const vsc = async (id: string) => (await getDocData(`vsc_system_athletes/${id}`))?.vscPoints;
const challengeByTitle = async (title: string) => (await listDocs("vsc_pk_challenges")).find((c) => c.title === title);

test("Solo PK cược 20 VSC: 2 VĐV tự chấm, cùng ký, người thắng +20 / người thua -20 (1 lần)", async ({ browser }) => {
  const title = "E2E PK Solo " + Date.now();
  const host = await newUser(browser, "ath3");
  const guest = await newUser(browser, "ath4");
  const before3 = await vsc("VSC-T003");
  const before4 = await vsc("VSC-T004");
  await createAndJoin(host, guest, title, { wager: 20 });
  await play(host, guest, title, [[6, 4], [3, 7], [8, 2]]); // chủ kèo thắng 2-1 hiệp

  await expect.poll(async () => (await challengeByTitle(title))?.status).toBe("completed");
  await expect.poll(() => vsc("VSC-T003")).toBe(before3 + 20);
  expect(await vsc("VSC-T004")).toBe(before4 - 20);
  expect(host.errs.concat(guest.errs).filter((e) => /PERMISSION|wager/i.test(e))).toEqual([]);

  // Mở lại trận đã xong không cộng điểm lần 2
  await openArena(host, title);
  await host.waitForTimeout(2000);
  expect(await vsc("VSC-T003")).toBe(before3 + 20);
});

test("PK đồng đội CLB: 2 trưởng CLB tự chấm, cùng ký, trận hoàn thành", async ({ browser }) => {
  const title = "E2E PK Đội " + Date.now();
  const host = await newUser(browser, "ath1"); // trưởng CLB Sói
  const guest = await newUser(browser, "ath5"); // trưởng CLB Hổ
  await createAndJoin(host, guest, title, { team: true });
  await play(host, guest, title, [[6, 4], [5, 7], [8, 3]]);
  await expect.poll(async () => (await challengeByTitle(title))?.status).toBe("completed");
  const c = await challengeByTitle(title);
  expect(c.type).toBe("team_vs_team");
});
