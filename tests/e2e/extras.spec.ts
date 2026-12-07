import { test, expect } from "@playwright/test";
import { newUser, listDocs, createTournament, addReferee, addSystemAthletes, scoreIndividual, openTour } from "./helpers";

test("Nhật ký tập luyện: ghi 7/10 viên trúng, thống kê 70%", async ({ browser }) => {
  const p = await newUser(browser, "ath6");
  await p.goto("?tab=control_panel&subtab=training");
  await p.waitForTimeout(3500);
  for (let i = 0; i < 7; i++) await p.getByRole("button", { name: /TRÚNG \(\+1\)/ }).click();
  for (let i = 0; i < 3; i++) await p.getByRole("button", { name: /TRƯỢT \(0\)/ }).click();
  await p.getByRole("button", { name: /GHI LẠI LỊCH SỬ/ }).click();
  await expect(p.getByText("Trúng: 7/10 viên").first()).toBeVisible({ timeout: 15_000 });
  expect(p.errs).toEqual([]);
});

test("Tin nhắn riêng: gửi, người nhận có thông báo, mở ra thì hết chưa đọc", async ({ browser }) => {
  const a = await newUser(browser, "ath3");
  const b = await newUser(browser, "ath4");
  await a.getByRole("button", { name: /^tin nhắn$/i }).first().click();
  await a.getByText("Tìm kiếm hội viên mới...").click();
  await a.fill('input[placeholder="Nhập tên hoặc email VĐV..."]', "Phạm");
  await a.getByText("Phạm Dũng").last().click();
  await a.fill('input[placeholder="Nhập nội dung tin nhắn..."]', "Chào E2E");
  await a.keyboard.press("Enter");
  await expect.poll(async () => (await listDocs("vsc_chats")).some((c: any) => c.lastMessage?.text === "Chào E2E"), { timeout: 15_000 }).toBe(true);
  await expect.poll(async () => (await listDocs("vsc_notifications")).some((n: any) => n.type === "chat_reply"), { timeout: 15_000 }).toBe(true);

  await b.getByRole("button", { name: /^tin nhắn$/i }).first().click();
  await b.getByText("Chào E2E").first().click();
  await expect.poll(async () => {
    const c: any = (await listDocs("vsc_chats")).find((x: any) => x.lastMessage?.text === "Chào E2E");
    return Object.values(c?.unreadCount || {}).every((v) => v === 0);
  }, { timeout: 15_000 }).toBe(true);
  expect([...a.errs, ...b.errs]).toEqual([]);
});

test("QLTV: admin thấy danh sách kèm CLB; người thường thấy thông báo không có quyền", async ({ browser }) => {
  const p = await newUser(browser, "admin");
  await p.goto("?tab=qltv");
  await expect(p.locator("tr", { hasText: "ath1@test.vn" })).toContainText("CLB Sói", { timeout: 15_000 });
  const n = await newUser(browser, "ath2");
  await n.goto("?tab=qltv");
  await expect(n.getByText(/Chỉ quản trị viên hệ thống/)).toBeVisible({ timeout: 15_000 });
});

test("Xuất ảnh Tổng quan giải: tải về được file ảnh", async ({ browser }) => {
  const btc = await newUser(browser, "admin");
  const tour = await createTournament(btc, "Cá nhân", "E2E Xuất Ảnh");
  await addReferee(btc, tour);
  await addSystemAthletes(btc, tour);
  const ref = await newUser(browser, "ref");
  await scoreIndividual(ref, tour, { "VSC-T001": [7, 8] });
  await openTour(btc, tour);
  await btc.locator("#btn-export-share-dashboard").click();
  const dl = btc.waitForEvent("download", { timeout: 60_000 });
  await btc.getByRole("button", { name: /XUẤT ẢNH/ }).click();
  expect((await dl).suggestedFilename()).toMatch(/\.png$/);
});
