/**
 * Kiểm thử logic tính điểm lõi (src/utils/qualification.ts) — chạy nhanh, không cần emulator.
 * Chạy: npx tsx tests/scoring.test.ts
 */
import { calculateRounds, getHitCount, calculateTeamRounds, readHitCount, calculateTeamTotals, computeAthleteSurvival } from "../src/utils/qualification";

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


// ===== ĐỒNG ĐỘI =====
check("readHitCount chế độ nhập số", readHitCount([6], true) === 6 && readHitCount([T, T, F], false) === 2);
const td1 = { id: "t1", distance: "10m", multiplier: 2, isElimination: true, eliminationType: "count", eliminationValue: 2 } as any;
const td2 = { id: "t2", distance: "15m", multiplier: 1, isCumulative: true } as any;
const team = (id: string, t: string, s1: any[], s2: any[] = [], extra: any = {}) => ath(id, { t1: s1, t2: s2 }, { team: t, ...extra });
const tr = calculateTeamRounds([
  team("a1", "A", [T, T], [T]), team("a2", "A", [T, F], [T]),
  team("b1", "B", [T, F], [T]), team("b2", "B", [F, F], [F]),
  team("c1", "C", [T, T], [F]), team("c2", "C", [T, T], [F]),
], [td1, td2], { isDirectMode: false, effectiveShotsCount: 2 });
check("Đồng đội: điểm vòng = tổng trúng x hệ số", tr[0].scores.A.roundScore === 6 && tr[0].scores.C.roundScore === 8);
check("Đồng đội: 2 đội cao nhất đi tiếp, đội thấp bị loại", tr[0].eliminatedTeams.join() === "B" && tr[1].qualifiedTeams.sort().join() === "A,C",
  JSON.stringify({ e: tr[0].eliminatedTeams, q: tr[1].qualifiedTeams }));
check("Đồng đội: cộng dồn sang vòng sau", tr[1].scores.A.displayScore === 8 && tr[1].scores.C.displayScore === 8);
check("Đồng đội: đội đã bị loại không còn ở vòng sau", !tr[1].scores.B);

// Hoà ranh giới, solo phân định nhưng vẫn còn hoà một phần: đội solo cao nhất phải được giữ lại
const ts = { id: "t1", distance: "10m", multiplier: 1, isElimination: true, eliminationType: "count", eliminationValue: 2, isSolo: true } as any;
const trs = calculateTeamRounds([
  team("x1", "X", [T], [], { soloHits: { t1: 5 } }),
  team("y1", "Y", [T], [], { soloHits: { t1: 2 } }),
  team("z1", "Z", [T], [], { soloHits: { t1: 2 } }),
], [ts, td2], { isDirectMode: false, effectiveShotsCount: 1 });
check("Đồng đội solo: đội thắng solo rõ ràng vẫn đi tiếp khi 2 đội kia phải solo lại",
  trs[1].qualifiedTeams.includes("X") && (trs[0].pendingResoloTeams || []).sort().join() === "Y,Z",
  JSON.stringify({ q: trs[1].qualifiedTeams, re: trs[0].pendingResoloTeams }));

// Loại theo phần trăm: 50% của 4 đội = 2 đội
const tp = { id: "t1", distance: "10m", multiplier: 1, isElimination: true, eliminationType: "percent", eliminationValue: 50 } as any;
const trp = calculateTeamRounds([team("p", "P", [T, T]), team("q", "Q", [T, F]), team("r", "R", [F, F]), team("s", "S", [T, T, T].slice(0, 2))], [tp, td2], { isDirectMode: false, effectiveShotsCount: 2 });
check("Đồng đội: loại theo % (50% của 4 đội còn 2)", trp[1].qualifiedTeams.length === 2, JSON.stringify(trp[1].qualifiedTeams));

// ===== TỔNG ĐIỂM ĐỘI =====
{
  const r1 = { id: "t1", distance: "10m", multiplier: 1 } as any;
  const r2c = { id: "t2", distance: "15m", multiplier: 2, isCumulative: true } as any;
  const r2i = { id: "t2", distance: "15m", multiplier: 2 } as any;
  const ms = [team("m1", "M", [T, T], [T]), team("m2", "M", [T, F], [F]), team("n1", "N", [F, F], [T])];
  const cum = calculateTeamTotals(ms, [r1, r2c], calculateTeamRounds(ms, [r1, r2c], { isDirectMode: false, effectiveShotsCount: 2 }), { isDirectMode: false, hasAnyPrimary: false });
  check("Tổng đội cộng dồn: cộng mọi vòng", cum.M === 3 + 2 && cum.N === 2, JSON.stringify(cum));
  const ind = calculateTeamTotals(ms, [r1, r2i], calculateTeamRounds(ms, [r1, r2i], { isDirectMode: false, effectiveShotsCount: 2 }), { isDirectMode: false, hasAnyPrimary: false });
  check("Tổng đội vòng cuối độc lập: chỉ tính vòng cuối", ind.M === 2 && ind.N === 2, JSON.stringify(ind));
  const one = calculateTeamTotals(ms, [r1, r2c], [], { isDirectMode: false, hasAnyPrimary: false, selectedRound: 0, roundResults: calculateRounds(ms, [r1, r2c], 2) });
  check("Tổng đội theo 1 vòng đã chọn", one.M === 3 && one.N === 0, JSON.stringify(one));
  const mx = { id: "t1", distance: "10m", multiplier: 1, isMaxRoundScore: true } as any;
  const mxs = [team("k1", "K", [T, F], [T], {}), team("k2", "K", [T, T], [], { status: "Bỏ thi" })];
  const mt = calculateTeamTotals(mxs, [mx, r2i], calculateTeamRounds(mxs, [mx, r2i], { isDirectMode: false, effectiveShotsCount: 2 }), { isDirectMode: false, hasAnyPrimary: false });
  check("Tổng đội lấy vòng cao nhất, bỏ VĐV bỏ thi", mt.K === 2, JSON.stringify(mt));
  const pr = [team("p1", "P", [T, T], [], { isPrimaryTeam: true }), team("p2", "P", [T, T], [], {})];
  const pt = calculateTeamTotals(pr, [r1], [], { isDirectMode: false, hasAnyPrimary: true });
  const pt500 = calculateTeamTotals(pr, [r1], [], { isDirectMode: false, hasAnyPrimary: true, primaryOnlyInSum: false });
  check("Tổng đội chỉ tính VĐV bắn chính (trừ BXH 500 anh em)", pt.P === 2 && pt500.P === 4, JSON.stringify({ pt, pt500 }));
}

// ===== TRỤ HẠNG CÁ NHÂN =====
{
  const q1 = { id: "q1", distance: "10m", multiplier: 1, isElimination: true, eliminationType: "count", eliminationValue: 1 } as any;
  const q2 = { id: "q2", distance: "15m", multiplier: 2, isCumulative: true } as any;
  const as = [ath("A", { q1: [T, T], q2: [T, F] }), ath("B", { q1: [T, F] })];
  const rr = calculateRounds(as, [q1, q2], 2);
  const ctx = { competitionMode: "individual", roundResults: rr, teamRoundResults: [], isDirectMode: false, isPointModeActive: false, effectiveShotsCount: 2 };
  const sa = computeAthleteSurvival(as[0], [q1, q2], ctx);
  const sb = computeAthleteSurvival(as[1], [q1, q2], ctx);
  check("Trụ hạng: VĐV đi hết giải", sa.eliminatedInRoundIdx === null && sa.survivalVal === 2 && sa.survivalScore === 4, JSON.stringify(sa));
  check("Trụ hạng: VĐV bị loại ở vòng 1", sb.eliminatedInRoundIdx === 0 && sb.survivalVal === 0 && sb.survivalScore === 1, JSON.stringify(sb));
  const qs = { ...q1, isSolo: true };
  const tie = [ath("A", { q1: [T, T] }), ath("B", { q1: [T, T] })];
  const rt = calculateRounds(tie, [qs, q2], 2);
  const st = computeAthleteSurvival(tie[1], [qs, q2], { ...ctx, roundResults: rt });
  check("Trụ hạng: đang chờ solo thì chưa bị tính là loại", st.eliminatedInRoundIdx === null, JSON.stringify(st));
  const mx = { id: "q1", distance: "10m", multiplier: 1, isMaxRoundScore: true } as any;
  const mx2 = { id: "q2", distance: "15m", multiplier: 2, isMaxRoundScore: true } as any;
  const am = ath("M", { q1: [T, T], q2: [T, F] });
  const sm = computeAthleteSurvival(am, [mx, mx2], { ...ctx, roundResults: calculateRounds([am], [mx, mx2], 2) });
  check("Trụ hạng: chế độ lấy vòng cao nhất", sm.survivalScore === 2 && Math.abs(sm.survivalAccuracy - 75) < 0.01, JSON.stringify(sm));
}

console.log(out.join("\n"));
console.log(`\n${pass} đạt, ${fail} lỗi`);
process.exit(fail ? 1 : 0);
