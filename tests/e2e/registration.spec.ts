import { test, expect, Page } from "@playwright/test";
import { newUser, createTournament, openTour, getDocData, patchDoc } from "./helpers";

async function register(p: Page, tour: string, onBehalfIndex?: number) {
  await openTour(p, tour, "tournament_registration");
  if (onBehalfIndex !== undefined) await p.getByRole("button", { name: "ĐĂNG KÝ HỘ" }).nth(onBehalfIndex).click();
  else await p.getByRole("button", { name: /ĐĂNG KÝ THI ĐẤU$/i }).first().click();
  await p.locator(".fixed").last().getByRole("button", { name: /Tiếp Tục/i }).click();
  await p.getByRole("button", { name: /Xác Nhận Lần Cuối/i }).click();
  await p.waitForTimeout(3000);
}

const registeredIds = async (tour: string) =>
  ((await getDocData(`vsc_tournament_master_athletes/${tour}`))?.list || []).map((a: any) => a.id);

test("Đăng ký VĐV + bốc thăm SBD (VĐV tự bốc, BTC bốc phần còn lại)", async ({ browser }) => {
  const admin = await newUser(browser, "admin");
  const tour = await createTournament(admin, "Cá nhân", "E2E Đăng Ký");
  await patchDoc(`tournaments/${tour}`, { isNational: true });

  // VĐV đầu tiên tự đăng ký vào danh sách rỗng (trước đây bị luật Firestore chặn)
  const ath1 = await newUser(browser, "ath1");
  await register(ath1, tour);
  expect(await registeredIds(tour)).toEqual(["VSC-T001"]);
  expect(ath1.errs.filter((e) => /PERMISSION/i.test(e))).toEqual([]);

  // Trưởng CLB đăng ký hộ thành viên còn lại (Trần Bình)
  await register(ath1, tour, 0);
  const ath3 = await newUser(browser, "ath3");
  await register(ath3, tour);
  expect((await registeredIds(tour)).sort()).toEqual(["VSC-T001", "VSC-T002", "VSC-T003"]);

  // BTC mở cổng bốc thăm
  await openTour(admin, tour, "tournament_execution");
  await admin.getByRole("button", { name: /Bốc Thăm SBD \/ Số thứ tự/ }).first().click();
  await admin.getByRole("button", { name: /MỞ CỔNG BỐC THĂM SBD/ }).click();
  await expect.poll(async () => (await getDocData(`tournaments/${tour}`))?.isDrawingOpen).toBe(true);

  // VĐV tự bốc
  await openTour(ath3, tour, "tournament_registration");
  await ath3.getByRole("button", { name: /BẤM ĐỂ TỰ BỐC THĂM SBD/ }).click();
  await expect.poll(async () => (await getDocData(`tournaments/${tour}`))?.drawnNumbers?.["VSC-T003"]).toBeGreaterThan(0);

  // BTC bốc ngẫu nhiên phần còn lại
  await admin.getByRole("button", { name: /BTC BỐC THĂM NGẪU NHIÊN/ }).click();
  const ok = admin.getByRole("button", { name: /xác nhận|đồng ý|tiếp tục|bốc thăm ngay/i });
  if (await ok.count()) await ok.last().click();
  await expect.poll(async () => Object.keys((await getDocData(`tournaments/${tour}`))?.drawnNumbers || {}).length).toBe(3);

  const t = await getDocData(`tournaments/${tour}`);
  const nums = Object.values(t.drawnNumbers as Record<string, number>);
  expect(new Set(nums).size).toBe(3); // không trùng số
  expect(t.drawMethods["VSC-T003"]).toBe("self");
  expect(t.drawMethods["VSC-T001"]).toBe("btc");
});
