import { test, expect } from "@playwright/test";
import { newUser, createTournament, addReferee, addSystemAthletes, scoreIndividual, getDocData, openTour } from "./helpers";

test("Giải cá nhân: BTC tạo giải, trọng tài nhập + LƯU ĐIỂM, Live Board cập nhật ngay", async ({ browser }) => {
  const btc = await newUser(browser, "admin");
  const tour = await createTournament(btc, "Cá nhân", "E2E Giải Cá Nhân", "LUẬT E2E RIÊNG");
  await addReferee(btc, tour);
  await addSystemAthletes(btc, tour);

  // Mô tả giải được lưu lên giải (không chỉ trên máy)
  expect((await getDocData(`tournaments/${tour}`))?.tournamentDesc).toBe("LUẬT E2E RIÊNG");

  // Khán giả mở sẵn trang tổng quan
  const viewer = await newUser(browser, null);
  await openTour(viewer, tour);

  const ref = await newUser(browser, "ref");
  await scoreIndividual(ref, tour, { "VSC-T001": [7, 8], "VSC-T002": [4, 5], "VSC-T003": [9, 6] });
  expect(ref.errs.filter((e) => /denied|PERMISSION/i.test(e))).toEqual([]);

  // Điểm đã chuyển sang danh sách chính, bảng nhập điểm được dọn
  const main = (await getDocData(`vsc_tournament_athletes/${tour}`))?.list || [];
  // scores: { d1: số viên trúng | mảng trúng/trượt }
  const hits = (id: string) =>
    Object.values(main.find((a: any) => a.id === id)?.scores || {}).reduce(
      (s: number, v: any) => s + (Array.isArray(v) ? v.filter(Boolean).length : Number(v) || 0), 0);
  expect(hits("VSC-T001")).toBe(15);
  expect(hits("VSC-T003")).toBe(15);
  await expect
    .poll(async () => ((await getDocData(`vsc_tournament_input_athletes/${tour}`))?.list || []).length, { timeout: 20_000 })
    .toBe(0);
  // ...và không bị máy BTC (đang mở giải) ghi ngược lại sau đó
  await ref.waitForTimeout(5000);
  expect(((await getDocData(`vsc_tournament_input_athletes/${tour}`))?.list || []).length).toBe(0);

  // Khán giả thấy kỷ lục điểm mà không cần tải lại (7×10 + 8×15 = 190)
  await expect(viewer.getByText("190đ").first()).toBeVisible({ timeout: 20_000 });
});

test("Mở link thẳng vào Cài đặt giải: chủ giải ở lại Cài đặt, khán giả về Tổng quan", async ({ browser }) => {
  const admin = await newUser(browser, "admin");
  const tour = await createTournament(admin, "Cá nhân", "E2E Link Cài Đặt", "MÔ TẢ GỐC");

  const owner2 = await newUser(browser, "admin");
  await owner2.evaluate(() => localStorage.setItem("slingshot_active_tournament_desc", "MÔ TẢ CŨ TRÊN MÁY"));
  await openTour(owner2, tour, "settings");
  await owner2.waitForTimeout(2000);
  expect(new URL(owner2.url()).searchParams.get("tab")).toBe("settings");
  await expect(owner2.getByText("MÔ TẢ GỐC").first()).toBeVisible();

  const anon = await newUser(browser, null);
  await openTour(anon, tour, "settings");
  await anon.waitForTimeout(2000);
  expect(new URL(anon.url()).searchParams.get("tab")).toBe("dashboard");
});
