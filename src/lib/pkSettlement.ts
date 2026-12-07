import { db, auth, doc, getDoc, writeBatch, serverTimestamp } from "../firebase";
import type { PKChallenge } from "../types";

/**
 * Kết quả Solo PK theo đúng luật của app:
 *  - "by_sets": so số hiệp thắng
 *  - còn lại ("by_total_points", "by_target_shots"): so tổng điểm các hiệp
 * Trả về 1 nếu chủ kèo thắng, -1 nếu đối thủ thắng, 0 nếu hoà.
 * (Firestore rules tính lại y hệt để chống khai gian.)
 */
export function getPkOutcome(challenge: Pick<PKChallenge, "winMechanism" | "scores">): 1 | -1 | 0 {
  const ch = (challenge.scores?.challengerScores || []).map((v) => Number(v) || 0);
  const op = (challenge.scores?.opponentScores || []).map((v) => Number(v) || 0);
  const bySets = (challenge.winMechanism || "by_sets") === "by_sets";

  let a = 0;
  let b = 0;
  if (bySets) {
    const len = Math.max(ch.length, op.length);
    for (let i = 0; i < len; i++) {
      const x = ch[i] || 0;
      const y = op[i] || 0;
      if (x > y) a++;
      else if (y > x) b++;
    }
  } else {
    a = ch.reduce((s, v) => s + v, 0);
    b = op.reduce((s, v) => s + v, 0);
  }
  return a > b ? 1 : b > a ? -1 : 0;
}

export type PkSettlementResult =
  | { status: "settled"; winnerAthleteId: string; loserAthleteId: string; wager: number }
  | { status: "already_settled" }
  | { status: "skipped"; reason: string };

/**
 * Quyết toán điểm cược VSC cho một trận Solo PK đã hoàn thành.
 * Ghi nguyên tử (1 batch): phiếu quyết toán + cộng điểm người thắng + trừ điểm người thua (không âm).
 * Gọi lại nhiều lần vẫn an toàn: mỗi trận chỉ quyết toán đúng 1 lần.
 */
// Gộp các lần gọi trùng lúc cho cùng 1 trận (nút ký + tự quyết toán lại có thể chạy song song)
const inFlightSettlements = new Map<string, Promise<PkSettlementResult>>();

export function settlePkWager(challengeId: string): Promise<PkSettlementResult> {
  const running = inFlightSettlements.get(challengeId);
  if (running) return running;
  const p = settlePkWagerOnce(challengeId).finally(() => inFlightSettlements.delete(challengeId));
  inFlightSettlements.set(challengeId, p);
  return p;
}

async function settlePkWagerOnce(challengeId: string): Promise<PkSettlementResult> {
  const user = auth.currentUser;
  if (!user) return { status: "skipped", reason: "not_signed_in" };

  const settlementRef = doc(db, "vsc_pk_settlements", challengeId);
  const existingSettlement = await getDoc(settlementRef);
  if (existingSettlement.exists()) return { status: "already_settled" };

  const challengeSnap = await getDoc(doc(db, "vsc_pk_challenges", challengeId));
  if (!challengeSnap.exists()) return { status: "skipped", reason: "challenge_not_found" };
  const challenge = { id: challengeSnap.id, ...(challengeSnap.data() as any) } as PKChallenge & {
    challengerAthleteId?: string;
  };

  const wager = Number(challenge.vscWager) || 0;
  if (challenge.type !== "solo_1v1" || challenge.status !== "completed" || wager <= 0) {
    return { status: "skipped", reason: "not_applicable" };
  }
  const chAid = challenge.challengerAthleteId || "";
  const opAid = challenge.opponentAthleteId || "";
  if (!chAid || !opAid) return { status: "skipped", reason: "missing_athlete_id" };

  const outcome = getPkOutcome(challenge);
  if (outcome === 0) return { status: "skipped", reason: "draw" };

  const winnerAthleteId = outcome === 1 ? chAid : opAid;
  const loserAthleteId = outcome === 1 ? opAid : chAid;

  const [winnerSnap, loserSnap] = await Promise.all([
    getDoc(doc(db, "vsc_system_athletes", winnerAthleteId)),
    getDoc(doc(db, "vsc_system_athletes", loserAthleteId)),
  ]);
  if (!winnerSnap.exists() || !loserSnap.exists()) return { status: "skipped", reason: "athlete_not_found" };

  const winnerPoints = Number(winnerSnap.data()?.vscPoints) || 0;
  const loserPoints = Number(loserSnap.data()?.vscPoints) || 0;

  const batch = writeBatch(db);
  batch.set(settlementRef, {
    challengeId,
    winnerAthleteId,
    loserAthleteId,
    wager,
    createdBy: user.uid,
    createdAt: serverTimestamp(),
  });
  batch.update(doc(db, "vsc_system_athletes", winnerAthleteId), {
    vscPoints: winnerPoints + wager,
    lastPkSettlement: challengeId,
  });
  batch.update(doc(db, "vsc_system_athletes", loserAthleteId), {
    vscPoints: Math.max(0, loserPoints - wager),
    lastPkSettlement: challengeId,
  });
  try {
    await batch.commit();
  } catch (err) {
    // Máy khác (đối thủ / trọng tài) vừa quyết toán xong trước: coi như đã quyết toán, không báo lỗi
    const again = await getDoc(settlementRef).catch(() => null);
    if (again?.exists()) return { status: "already_settled" };
    throw err;
  }

  return { status: "settled", winnerAthleteId, loserAthleteId, wager };
}
