/**
 * Kiểm thử logic tính điểm lõi (src/utils/qualification.ts) — chạy nhanh, không cần emulator.
 * Chạy: npx tsx tests/scoring.test.ts
 */
import { calculateRounds, getHitCount } from "../src/utils/qualification";

let pass = 0, fail = 0;
const out: string[] = [];
function check(name: string, cond: boolean, detail = "") {
  if (cond) { pass++; out.push(`ok    ${name}`); } else { fail++; out.push(`FAIL  ${name} ${detail}`); }
}
const T = true, F = false;
const ath = (id: string, scores: Record<string, any[]>, extra: any = {}) => ({ id, name: id, team: "X", scores, ...extra }) as any;

// getHitCount: chấm từng phát (true/false) và nhập số trúng
check("getHitCount đếm phát trúng", getHitCount([T, F, T, T]) === 3);
check("getHitCount chế độ nhập số", getHitCount([7]) === 7);
check("getHitCount chế độ nhập chuỗi số", getHitCount(["5"]) === 5);
check("getHitCount rỗng", getHitCount([]) === 0);

// Hệ số nhân và cộng dồn
const d1 = { id: "d1", distance: "10m", multiplier: 1 } as any;
const d2 = { id: "d2", distance: "15m", multiplier: 2, isCumulative: true } as any;
const r = calculateRounds([ath("A", { d1: [T, T, F], d2: [T, F, F] }), ath("B", { d1: [T, F, F], d2: [T, T, T] })], [d1, d2], 3);
check("Điểm vòng = số trúng x hệ số", r[1].scores.A.roundScore === 2 && r[1].scores.B.roundScore === 6);
check("Cộng dồn qua các vòng", r[1].scores.A.displayScore === 4 && r[1].scores.B.displayScore === 7);
check("Vòng không cộng dồn chỉ tính vòng đó", r[0].scores.A.displayScore === 2);
check("Độ chính xác theo số phát", Math.abs(r[0].scores.A.accuracy - 66.666) < 0.01);

// Loại theo số lượng
const e1 = { id: "e1", distance: "10m", multiplier: 1, isElimination: true, eliminationType: "count", eliminationValue: 2 } as any;
const e2 = { id: "e2", distance: "15m", multiplier: 1 } as any;
const r2 = calculateRounds([
  ath("A", { e1: [T, T, T] }), ath("B", { e1: [T, T, F] }), ath("C", { e1: [T, F, F] }),
], [e1, e2], 3);
check("Loại: 2 người cao nhất đi tiếp", JSON.stringify([...r2[1].qualifiedIds].sort()) === JSON.stringify(["A", "B"]), JSON.stringify(r2[1].qualifiedIds));
check("Loại: người thấp nhất bị loại", r2[0].eliminatedIds.includes("C"));

// Hoà ở ranh giới + SOLO: chờ bắn solo, rồi phân định bằng soloHits
const s1 = { id: "s1", distance: "10m", multiplier: 1, isElimination: true, eliminationType: "count", eliminationValue: 1, isSolo: true } as any;
const pending = calculateRounds([ath("A", { s1: [T, T] }), ath("B", { s1: [T, T] })], [s1, e2], 2);
check("Hoà ở ranh giới: cả 2 chờ bắn solo", (pending[0].pendingSoloIds || []).length === 2);
const decided = calculateRounds([
  ath("A", { s1: [T, T] }, { soloHits: { s1: 3 } }),
  ath("B", { s1: [T, T] }, { soloHits: { s1: 1 } }),
], [s1, e2], 2);
check("Solo xong: người solo cao hơn đi tiếp", decided[1].qualifiedIds.includes("A") && decided[0].eliminatedIds.includes("B"),
  JSON.stringify({ q: decided[1].qualifiedIds, e: decided[0].eliminatedIds }));

// VĐV bỏ thi không được xếp
const r3 = calculateRounds([ath("A", { d1: [T] }), ath("Z", { d1: [T] }, { status: "Bỏ thi" })], [d1], 1);
check("VĐV bỏ thi không vào vòng", !r3[0].qualifiedIds.includes("Z"));

console.log(out.join("\n"));
console.log(`\n${pass} đạt, ${fail} lỗi`);
process.exit(fail ? 1 : 0);
