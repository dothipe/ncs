import { Browser, Page, expect } from "@playwright/test";

export const PASSWORD = "secret123";
const DB_URL =
  "http://127.0.0.1:8080/v1/projects/ncs-vscs-asia/databases/ai-studio-ncsvscvietnamsli-8b781f81-bfed-4913-9810-6113db23caba/documents";

export type UserKey = "admin" | "btc" | "ref" | "ath1" | "ath2" | "ath3" | "ath4" | "ath5" | "ath6";
export const emailOf = (k: UserKey) => (k === "admin" ? "nahnatofficial@gmail.com" : `${k}@test.vn`);

export interface TestPage extends Page {
  errs: string[];
  lastDialog?: string;
}

/** Mở 1 trình duyệt riêng (context mới) và đăng nhập. key = null: khán giả. */
export async function newUser(browser: Browser, key: UserKey | null): Promise<TestPage> {
  const ctx = await browser.newContext();
  const p = (await ctx.newPage()) as TestPage;
  p.errs = [];
  p.on("pageerror", (e) => p.errs.push("PAGEERR " + e.message));
  p.on("console", (m) => {
    if (m.type() === "error" && !/ERR_TUNNEL|favicon|Failed to load resource/.test(m.text())) p.errs.push(m.text().slice(0, 300));
  });
  p.on("dialog", (d) => { p.lastDialog = d.message(); d.accept(); });
  await p.goto("?tab=home");
  await p.waitForTimeout(2000);
  if (key) {
    await p.getByText(/ĐĂNG KÝ \| ĐĂNG NHẬP/).first().click();
    await p.fill("input[type=email]", emailOf(key));
    await p.fill("input[type=password]", PASSWORD);
    await p.locator("form button[type=submit]").first().click();
    await p.waitForTimeout(2500);
    const later = p.getByRole("button", { name: "Để sau" });
    if (await later.count()) await later.first().click();
  }
  return p;
}

export async function openTour(p: Page, tour: string, tab = "dashboard") {
  await p.goto(`?tour=${tour}&tab=${tab}`);
  await p.waitForTimeout(3500);
}

export async function nav(p: Page, name: RegExp) {
  await p.getByRole("button", { name }).first().click();
  await p.waitForTimeout(1000);
}

/** Đóng popup thông báo nổi (nếu có) che các nút. */
export async function dismissOverlay(p: Page) {
  const ov = p.locator('div.fixed.inset-0[class*="z-[100001]"]');
  if (await ov.count()) {
    await ov.first().locator("button").last().click();
    await p.waitForTimeout(500);
  }
}

// ---------- Đọc dữ liệu trực tiếp từ emulator (bỏ qua rules) ----------
type FsValue = Record<string, any>;
export function fsDecode(v: FsValue | undefined): any {
  if (!v) return undefined;
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("nullValue" in v) return null;
  if ("timestampValue" in v) return v.timestampValue;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(fsDecode);
  if ("mapValue" in v) {
    const o: any = {};
    for (const [k, x] of Object.entries(v.mapValue.fields || {})) o[k] = fsDecode(x as FsValue);
    return o;
  }
  return undefined;
}

export async function getDocData(path: string): Promise<any | null> {
  const r = await fetch(`${DB_URL}/${path}`, { headers: { Authorization: "Bearer owner" } });
  if (r.status === 404) return null;
  const j = await r.json();
  return fsDecode({ mapValue: { fields: j.fields || {} } });
}

export async function listDocs(collection: string): Promise<any[]> {
  const r = await fetch(`${DB_URL}/${collection}?pageSize=500`, { headers: { Authorization: "Bearer owner" } });
  const j = await r.json();
  return (j.documents || []).map((d: any) => ({ _id: d.name.split("/").pop(), ...fsDecode({ mapValue: { fields: d.fields || {} } }) }));
}

export async function patchDoc(path: string, fields: Record<string, boolean | string | number>) {
  const enc = (v: any) => (typeof v === "boolean" ? { booleanValue: v } : typeof v === "number" ? { integerValue: String(v) } : { stringValue: v });
  const mask = Object.keys(fields).map((k) => `updateMask.fieldPaths=${k}`).join("&");
  const body = { fields: Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, enc(v)])) };
  await fetch(`${DB_URL}/${path}?${mask}`, {
    method: "PATCH",
    headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

// ---------- Giải đấu ----------
/** Tạo giải qua giao diện, trả về id giải. */
export async function createTournament(p: Page, kind: "Cá nhân" | "Đồng đội" | "Kết hợp", name: string, desc?: string) {
  await p.goto("?tab=home");
  await p.waitForTimeout(1500);
  await p.getByText("TẠO GIẢI ĐẤU MỚI", { exact: false }).first().click();
  await p.waitForTimeout(800);
  const heading = { "Cá nhân": /^Thi đấu Cá Nhân/i, "Đồng đội": /^Thi đấu Đồng Đội/i, "Kết hợp": /kết hợp/i }[kind];
  await p.getByRole("heading", { name: heading }).first().click();
  await p.waitForTimeout(800);
  await p.fill('input[placeholder="e.g. Giải Slingshot Việt Nam Cup"]', name);
  if (desc) await p.fill('textarea[placeholder^="Nhập chi tiết về điều lệ"]', desc);
  await p.getByRole("button", { name: /Đồng Ý Tạo Mới/ }).click();
  await expect.poll(() => new URL(p.url()).searchParams.get("tour") || "", { timeout: 20_000 }).toMatch(/^tour-\d+$/);
  return new URL(p.url()).searchParams.get("tour")!;
}

export async function addReferee(p: Page, tour: string, email = "ref@test.vn") {
  await openTour(p, tour, "settings");
  await p.fill("#referee-email-input", email);
  await p.locator("#referee-email-input").locator("xpath=following-sibling::button").click();
  await expect.poll(async () => (await getDocData(`tournaments/${tour}`))?.referees || []).toContain(email);
}

/** BTC thêm toàn bộ VĐV hệ thống vào giải (tick BẮN CHÍNH nếu primary). */
export async function addSystemAthletes(p: Page, tour: string, primary = false) {
  await openTour(p, tour, "dashboard");
  await nav(p, /^\s*cài đặt\s*$/i);
  await nav(p, /quản lý vđv giải/i);
  await nav(p, /thêm vđv hệ thống/i);
  if (primary) {
    const cbs = p.locator('label:has-text("BẮN CHÍNH") input[type=checkbox]');
    for (let i = 0; i < (await cbs.count()); i++) await cbs.nth(i).check();
  }
  for (let i = 0; i < 8; i++) {
    const bt = p.getByRole("button", { name: "Thêm", exact: true });
    if (!(await bt.count())) break;
    await bt.first().click();
    await p.waitForTimeout(900);
  }
  const close = p.getByRole("button", { name: "Đóng", exact: true });
  if (await close.count()) await close.first().click();
  await p.waitForTimeout(1500);
}

/** Trọng tài gọi VĐV, đánh số viên trúng từng vòng, rồi LƯU ĐIỂM. hits: {id: [vòng1, vòng2]} */
export async function scoreIndividual(p: Page, tour: string, hits: Record<string, number[]>) {
  await openTour(p, tour);
  await nav(p, /nhập\/ghi điểm/i);
  await nav(p, /^\s*nhập điểm\s*$/i);
  if (!(await p.getByRole("button", { name: /lưu điểm \(/i }).count())) {
    await p.locator("button:has(svg.lucide-plus)").last().click();
    await p.getByText(/Chọn tất cả kết quả/).click();
    await p.getByRole("button", { name: /gọi \d+ vđv/i }).click();
    await p.waitForTimeout(2500);
  }
  for (const [id, h] of Object.entries(hits)) {
    const card = p.locator("div", { has: p.locator(`text=ID: ${id}`) }).filter({ has: p.locator("table") }).last();
    const titles = await card.locator('td[title^="Cự ly"]').evaluateAll((es) => es.map((e) => (e as HTMLElement).title));
    const dists = [...new Set(titles.map((t) => t.replace(/^Cự ly: (.*), Lượt: \d+$/, "$1")))];
    for (let r = 0; r < dists.length && r < h.length; r++) {
      const n = titles.filter((t) => t.startsWith(`Cự ly: ${dists[r]},`)).length;
      // Bấm 1 lần = trúng, bấm 2 lần = trượt (mỗi viên đều phải được bắn)
      for (let k = 1; k <= n; k++) {
        const c = card.locator(`td[title="Cự ly: ${dists[r]}, Lượt: ${k}"]`);
        await c.click();
        if (k > h[r]) await c.click();
      }
    }
  }
  // Chờ bảng nhập điểm đồng bộ xong rồi mới lưu
  await p.waitForTimeout(2500);
  await p.getByRole("button", { name: /lưu điểm \(/i }).click();
  await p.waitForTimeout(800);
  await p.getByRole("button", { name: /đồng ý lưu điểm/i }).click();
  await p.waitForTimeout(6000);
}
