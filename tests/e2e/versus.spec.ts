import { test, expect, Page } from "@playwright/test";
import { newUser, getDocData, listDocs, TestPage } from "./helpers";

type GroupFmt = "Đấu Vòng Tròn" | "Đấu Mini PK" | "Bắn điểm bảng";
type KoFmt = "So tổng điểm lượt" | "Đấu Hiệp (Set)" | "Nhanh Chậm (Sudden)";

/** BTC tạo Cúp 2 bảng x 3 VĐV, 2 người đi tiếp mỗi bảng. */
async function createCup(p: Page, name: string, groupFmt: GroupFmt, koFmt: KoFmt, redrawSemis = false) {
  await p.goto("?tab=versus_tournament");
  await p.waitForTimeout(2500);
  await p.getByRole("button", { name: /THIẾT LẬP & TẠO CÚP MỚI/ }).click();
  await p.fill('input[placeholder="e.g. Cúp Champions League VSC"]', name);
  const sels = p.locator("select");
  await sels.nth(0).selectOption({ label: "2 Bảng" });
  await sels.nth(1).selectOption({ label: "2 VĐV" });
  await sels.nth(2).selectOption({ label: "3 VĐV" });
  await p.getByRole("button", { name: groupFmt, exact: true }).click();
  await p.getByRole("button", { name: koFmt, exact: true }).click();
  if (redrawSemis) await p.locator("input[name=semiDrawOption]").nth(1).check();
  await p.getByText("VĐV Hệ Thống", { exact: true }).first().click();
  for (let i = 0; i < 8; i++) {
    const bt = p.getByRole("button", { name: "Thêm", exact: true });
    if (!(await bt.count())) break;
    await bt.first().click();
    await p.waitForTimeout(600);
  }
  await p.getByRole("button", { name: "Đóng", exact: true }).first().click();
  await p.getByRole("button", { name: /bốc thăm/i }).first().click();
  await expect.poll(() => new URL(p.url()).searchParams.get("tour") || "", { timeout: 20_000 }).toMatch(/^tour-versus-/);
  return new URL(p.url()).searchParams.get("tour")!;
}

async function openCoordinate(p: Page, cup: string) {
  await p.goto(`?tour=${cup}`);
  await p.waitForTimeout(3500);
  await p.getByRole("button", { name: /Điều phối Đối Kháng/ }).click();
  await p.waitForTimeout(1500);
}

const SCORE_BTN = /GHI NHẬN KẾT QUẢ|^Nhập điểm$/i;

/** Ghi kết quả trận đầu tiên còn nút nhập. decider: tên người thắng khi hòa ở knockout / Mini PK. */
const ALL_NAMES = ["Nguyễn Văn An", "Trần Bình", "Lê Cường", "Phạm Dũng", "Hoàng Em", "Vũ Phong"];

async function scoreNext(p: Page, a: number, b: number, decider?: string) {
  await p.getByRole("button", { name: SCORE_BTN }).first().click();
  const m = p.locator(".fixed").last();
  const nums = m.locator("input[type=number]");
  await nums.nth(0).fill(String(a));
  await nums.nth(1).fill(String(b));
  await p.getByRole("button", { name: "Lưu Kết Quả" }).click();
  await p.waitForTimeout(1200);
  if (decider) {
    // "*" = chọn đấu thủ nào cũng được (người đứng sau trong hộp thoại)
    const names = decider === "*" ? ALL_NAMES : [decider];
    const btn = m.getByRole("button", { name: new RegExp(`^(${names.join("|")})$`) });
    await btn.last().click();
    await p.getByRole("button", { name: "Lưu Kết Quả" }).click();
  }
  await p.waitForTimeout(1500);
}

async function generateKnockout(p: Page) {
  await p.getByRole("button", { name: /Sinh Nhánh Knockout/ }).click();
  await p.getByRole("button", { name: "Sinh Nhánh Ngay" }).click();
  await p.waitForTimeout(3000);
}

const matchesOf = async (cup: string) => (await listDocs("versus_matches")).filter((m) => m.versusTournamentId === cup);
const cupStatus = async (cup: string) => (await getDocData(`versus_tournaments/${cup}`))?.status;

test("Cúp vòng tròn: trọng tài được thêm ghi kết quả; sinh nhánh; chung kết hòa phân định Sudden Death", async ({ browser }) => {
  const btc = await newUser(browser, "btc");
  const cup = await createCup(btc, "E2E Cúp Vòng Tròn", "Đấu Vòng Tròn", "So tổng điểm lượt");
  expect((await getDocData(`versus_tournaments/${cup}`))?.creatorId).toBeTruthy();
  expect(await matchesOf(cup)).toHaveLength(6);

  // BTC thêm trọng tài trong Cài đặt > Nhân sự Cúp
  await btc.goto(`?tour=${cup}&tab=settings`);
  await btc.waitForTimeout(3500);
  await btc.fill("#versus-referee-email-input", "ref@test.vn");
  await btc.locator("#versus-referee-email-input").locator("xpath=following-sibling::button").click();
  await expect.poll(async () => (await getDocData(`tournaments/${cup}`))?.referees || []).toContain("ref@test.vn");

  // Trọng tài ghi được kết quả, nhưng không thấy nút sinh nhánh / xoá cúp
  const ref = await newUser(browser, "ref");
  await openCoordinate(ref, cup);
  await expect(ref.getByRole("button", { name: /Sinh Nhánh Knockout/ })).toHaveCount(0);
  await scoreNext(ref, 9, 4);
  expect(ref.errs.filter((e) => /PERMISSION/i.test(e))).toEqual([]);

  // Khán giả / VĐV không có quyền điều phối
  const ath = await newUser(browser, "ath2");
  await ath.goto(`?tour=${cup}`);
  await ath.waitForTimeout(3500);
  await expect(ath.getByRole("button", { name: /Điều phối Đối Kháng/ })).toHaveCount(0);

  await openCoordinate(btc, cup);
  for (const [a, b] of [[8, 6], [5, 9], [7, 3], [6, 8], [9, 2]]) await scoreNext(btc, a, b);
  expect((await matchesOf(cup)).filter((m) => m.stage === "group" && m.status === "completed")).toHaveLength(6);

  await generateKnockout(btc);
  const ko = (await matchesOf(cup)).filter((m) => m.stage === "knockout");
  expect(ko).toHaveLength(3);
  await scoreNext(btc, 12, 10);
  await scoreNext(btc, 9, 11);

  // Chung kết hòa: phải chọn người thắng
  const final = (await matchesOf(cup)).find((m) => m.stage === "knockout" && m.koRound === "final");
  await scoreNext(btc, 13, 13, final.playerB.name);
  await expect.poll(() => cupStatus(cup)).toBe("completed");
  const done = (await matchesOf(cup)).find((m) => m.stage === "knockout" && m.koRound === "final");
  expect(done.winnerId).toBe(final.playerB.id);
});

test("Cúp Mini PK: không cho ghi trận chưa đủ 2 đấu thủ; bốc thăm lại bán kết; knockout đấu Set", async ({ browser }) => {
  const btc = await newUser(browser, "btc");
  const cup = await createCup(btc, "E2E Cúp Mini PK", "Đấu Mini PK", "Đấu Hiệp (Set)", true);
  await openCoordinate(btc, cup);

  // Chỉ 2 trận vòng 1 có đủ đấu thủ được hiện nút ghi kết quả (chung kết bảng đang chờ)
  await expect(btc.getByRole("button", { name: SCORE_BTN })).toHaveCount(2);

  await scoreNext(btc, 6, 6, "*"); // hòa -> phải chọn người thắng
  for (let i = 0; i < 3; i++) await scoreNext(btc, 8, 5);
  const group = (await matchesOf(cup)).filter((m) => m.stage === "group");
  expect(group.every((m) => m.status === "completed" && (m.winnerId || !m.playerA?.id || !m.playerB?.id))).toBe(true);

  await generateKnockout(btc);
  await btc.getByRole("button", { name: /Bốc thăm cặp Bán Kết/ }).click();
  await btc.waitForTimeout(2500);
  await scoreNext(btc, 3, 1);
  await scoreNext(btc, 2, 3);
  await scoreNext(btc, 3, 2);
  await expect.poll(() => cupStatus(cup)).toBe("completed");
});

test("Cúp Bắn điểm bảng: nhập tổng điểm từng VĐV, sinh nhánh, knockout Sudden", async ({ browser }) => {
  const btc = (await newUser(browser, "btc")) as TestPage;
  const cup = await createCup(btc, "E2E Cúp Bắn Điểm", "Bắn điểm bảng", "Nhanh Chậm (Sudden)");
  await openCoordinate(btc, cup);
  const scores = [50, 70, 60, 40, 90, 80];
  for (let i = 0; i < scores.length; i++) {
    await btc.evaluate((v) => { window.prompt = () => v; }, String(scores[i]));
    await btc.getByRole("button", { name: "Nhập", exact: true }).nth(i).click();
    await btc.waitForTimeout(1200);
  }
  await expect.poll(async () => Object.keys((await getDocData(`versus_tournaments/${cup}`))?.athleteScores || {}).length).toBe(6);

  await generateKnockout(btc);
  await scoreNext(btc, 1, 0);
  await scoreNext(btc, 0, 1);
  await scoreNext(btc, 1, 0);
  await expect.poll(() => cupStatus(cup)).toBe("completed");
});
