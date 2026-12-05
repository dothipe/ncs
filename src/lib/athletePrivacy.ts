// ---------------------------------------------------------------------------
// BẢO VỆ THÔNG TIN CÁ NHÂN VĐV (CCCD, NGÀY SINH)
// - Danh sách VĐV công khai (giải đấu, hệ thống VSC) KHÔNG còn chứa idCard / dob.
// - Dữ liệu riêng tư nằm ở:
//     vsc_athlete_private/{athleteId}                       -> VĐV chính chủ + admin
//     vsc_tournament_private/{tourId}/athletes/{athleteId}  -> BTC/sub-admin giải đó + admin + VĐV chính chủ
//     vsc_user_private/{uid}                                -> chính chủ + admin
// - Khi ghi: tách phần riêng tư ra khỏi danh sách công khai.
// - Khi đọc: người có quyền sẽ được ghép lại (hydrate) để hiển thị / xuất file như cũ.
// ---------------------------------------------------------------------------
import { auth, db, doc, getDoc, getDocs, setDoc, updateDoc, collection, onSnapshot } from "../firebase";
import { deleteField } from "firebase/firestore";

export const PRIVATE_ATHLETE_FIELDS = ["idCard", "dob"] as const;

export interface AthletePrivate {
  idCard?: string;
  dob?: string;
  email?: string;
}

function hasPrivateKeys(a: any): boolean {
  return !!a && typeof a === "object" && PRIVATE_ATHLETE_FIELDS.some((k) => k in a);
}

/** Bỏ idCard / dob khỏi 1 VĐV (trả về bản sao). */
export function stripAthletePrivate<T>(a: T): T {
  if (!hasPrivateKeys(a)) return a;
  const copy: any = { ...(a as any) };
  PRIVATE_ATHLETE_FIELDS.forEach((k) => delete copy[k]);
  return copy;
}

/** Bỏ idCard / dob khỏi cả danh sách. */
export function stripPrivateList<T>(list: T[] | undefined | null): T[] {
  if (!Array.isArray(list)) return [];
  return list.map((a) => stripAthletePrivate(a));
}

/**
 * Như stripPrivateList, nhưng VĐV nào giống hệt bản trên server thì giữ nguyên bản server
 * (dữ liệu cũ chưa chuyển đổi). Nhờ vậy VĐV tự đăng ký vẫn thoả rule "chỉ thêm 1 VĐV vào cuối".
 */
export function stripPrivateListPreserving<T extends { id?: string }>(list: T[] | undefined | null, serverRaw?: any[]): T[] {
  if (!Array.isArray(list)) return [];
  if (!Array.isArray(serverRaw) || serverRaw.length === 0) return stripPrivateList(list);
  const byId = new Map(serverRaw.filter((a) => a && a.id).map((a) => [a.id, a]));
  return list.map((a: any) => {
    const srv = a && a.id ? byId.get(a.id) : undefined;
    if (srv && JSON.stringify(a) === JSON.stringify(srv)) return srv;
    return stripAthletePrivate(a);
  });
}

/**
 * Lấy phần riêng tư mà danh sách cục bộ đang mang (chỉ những VĐV có khoá idCard/dob,
 * tức là dữ liệu đã được ghép cho người có quyền hoặc vừa nhập tay).
 */
export function extractPrivateEntries(list: any[] | undefined | null): Record<string, AthletePrivate> {
  const out: Record<string, AthletePrivate> = {};
  (list || []).forEach((a) => {
    if (!a || !a.id || !hasPrivateKeys(a)) return;
    out[a.id] = {
      idCard: typeof a.idCard === "string" ? a.idCard : "",
      dob: typeof a.dob === "string" ? a.dob : "",
      email: typeof a.email === "string" ? a.email.trim().toLowerCase() : "",
    };
  });
  return out;
}

/** Ghép dữ liệu riêng tư vào danh sách (giữ nguyên VĐV không có dữ liệu riêng). */
export function hydrateList<T extends { id?: string }>(list: T[], priv: Record<string, AthletePrivate>): T[] {
  if (!Array.isArray(list) || !priv || Object.keys(priv).length === 0) return list;
  return list.map((a: any) => {
    const p = a && a.id ? priv[a.id] : undefined;
    if (!p) return a;
    return { ...a, idCard: p.idCard || a.idCard || "", dob: p.dob || a.dob || "" };
  });
}

const samePriv = (a?: AthletePrivate, b?: AthletePrivate) =>
  (a?.idCard || "") === (b?.idCard || "") && (a?.dob || "") === (b?.dob || "");

const isEmptyPriv = (p?: AthletePrivate) => !p || (!(p.idCard || "").trim() && !(p.dob || "").trim());

// ---------------------------------------------------------------------------
// DỮ LIỆU RIÊNG THEO GIẢI
// ---------------------------------------------------------------------------
const tourPrivateCache: Record<string, Record<string, AthletePrivate>> = {};

function rememberTourPrivate(tourId: string, map: Record<string, AthletePrivate>) {
  tourPrivateCache[tourId] = { ...(tourPrivateCache[tourId] || {}), ...map };
}

/**
 * Ghi các mục riêng tư đã đổi của 1 giải. Ai không có quyền (vd. trọng tài) thì bị
 * rules từ chối -> chỉ log, không làm hỏng luồng ghi điểm.
 */
export async function saveTournamentPrivateEntries(tourId: string, entries: Record<string, AthletePrivate>) {
  if (!tourId || !auth.currentUser) return;
  const known = tourPrivateCache[tourId] || {};
  const writes = Object.entries(entries)
    .filter(([id, p]) => !samePriv(p, known[id]) && !(isEmptyPriv(p) && !known[id]))
    .map(async ([id, p]) => {
      try {
        await setDoc(doc(db, "vsc_tournament_private", tourId, "athletes", id), {
          idCard: (p.idCard || "").trim(),
          dob: p.dob || "",
          email: p.email || "",
        });
        rememberTourPrivate(tourId, { [id]: p });
      } catch (err: any) {
        if (err?.code !== "permission-denied") console.warn("[privacy] Không ghi được dữ liệu riêng của VĐV", id, err);
      }
    });
  await Promise.all(writes);
}

/**
 * Theo dõi dữ liệu riêng của 1 giải. Chỉ BTC / sub-admin / admin đọc được cả danh sách;
 * người khác nhận {} (rules từ chối, bỏ qua lặng lẽ).
 */
export function subscribeTournamentPrivate(tourId: string, callback: (map: Record<string, AthletePrivate>) => void) {
  if (!tourId || !auth.currentUser) return () => {};
  return onSnapshot(
    collection(db, "vsc_tournament_private", tourId, "athletes"),
    (snap) => {
      const map: Record<string, AthletePrivate> = {};
      snap.forEach((d) => {
        map[d.id] = d.data() as AthletePrivate;
      });
      tourPrivateCache[tourId] = map;
      callback(map);
    },
    () => callback({})
  );
}

// ---------------------------------------------------------------------------
// DỮ LIỆU RIÊNG CỦA VĐV HỆ THỐNG VSC
// ---------------------------------------------------------------------------
const athletePrivateCache: Record<string, AthletePrivate> = {};

export async function saveAthletePrivateEntries(entries: Record<string, AthletePrivate>) {
  if (!auth.currentUser) return;
  const writes = Object.entries(entries)
    .filter(([id, p]) => !samePriv(p, athletePrivateCache[id]) && !(isEmptyPriv(p) && !athletePrivateCache[id]))
    .map(async ([id, p]) => {
      try {
        await setDoc(doc(db, "vsc_athlete_private", id), { idCard: (p.idCard || "").trim(), dob: p.dob || "" });
        athletePrivateCache[id] = p;
      } catch (err: any) {
        if (err?.code !== "permission-denied") console.warn("[privacy] Không ghi được hồ sơ riêng VĐV", id, err);
      }
    });
  await Promise.all(writes);
}

/**
 * Ghép dữ liệu riêng cho danh sách VĐV hệ thống:
 * - Admin: theo dõi toàn bộ vsc_athlete_private.
 * - Người dùng thường: chỉ đọc hồ sơ của chính mình (theo email).
 */
export function subscribeAthletePrivate(
  getPublicList: () => any[],
  callback: (map: Record<string, AthletePrivate>) => void
) {
  let unsubAll: (() => void) | null = null;
  let stopped = false;
  let mode: "unknown" | "admin" | "self" = "unknown";
  const ownFetched = new Set<string>();

  const fetchOwn = () => {
    const email = auth.currentUser?.email?.trim().toLowerCase();
    if (!email) return;
    const mine = (getPublicList() || []).filter(
      (a) => a?.id && typeof a.email === "string" && a.email.trim().toLowerCase() === email && !ownFetched.has(a.id)
    );
    mine.forEach((a) => {
      ownFetched.add(a.id);
      getDoc(doc(db, "vsc_athlete_private", a.id))
        .then((s) => {
          if (stopped || !s.exists()) return;
          athletePrivateCache[a.id] = s.data() as AthletePrivate;
          callback({ ...athletePrivateCache });
        })
        .catch(() => {});
    });
  };

  const start = () => {
    if (unsubAll) { unsubAll(); unsubAll = null; }
    mode = "unknown";
    ownFetched.clear();
    if (!auth.currentUser) return;
    unsubAll = onSnapshot(
      collection(db, "vsc_athlete_private"),
      (snap) => {
        mode = "admin";
        snap.forEach((d) => { athletePrivateCache[d.id] = d.data() as AthletePrivate; });
        callback({ ...athletePrivateCache });
      },
      () => {
        mode = "self";
        unsubAll = null;
        fetchOwn();
      }
    );
  };

  const unsubAuth = auth.onAuthStateChanged(() => start());

  return {
    /** Gọi lại khi danh sách công khai thay đổi (để đọc hồ sơ mới của chính mình). */
    refresh: () => { if (mode === "self") fetchOwn(); },
    unsubscribe: () => {
      stopped = true;
      unsubAuth();
      if (unsubAll) unsubAll();
    },
  };
}

// ---------------------------------------------------------------------------
// DỮ LIỆU RIÊNG CỦA TÀI KHOẢN (users)
// ---------------------------------------------------------------------------
export async function saveUserPrivate(uid: string, data: { cccd?: string; birthDate?: string }) {
  const payload: any = {};
  if (data.cccd !== undefined) payload.cccd = (data.cccd || "").trim();
  if (data.birthDate !== undefined) payload.birthDate = data.birthDate || "";
  if (Object.keys(payload).length === 0) return;
  await setDoc(doc(db, "vsc_user_private", uid), payload, { merge: true });
}

export async function getUserPrivate(uid: string): Promise<{ cccd?: string; birthDate?: string } | null> {
  try {
    const s = await getDoc(doc(db, "vsc_user_private", uid));
    return s.exists() ? (s.data() as any) : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// CHUYỂN DỮ LIỆU CŨ (chỉ admin): đưa CCCD / ngày sinh đang nằm trong dữ liệu công khai
// sang kho riêng, rồi xoá khỏi bản công khai. Chạy lại nhiều lần vẫn an toàn.
// ---------------------------------------------------------------------------
export interface PrivacyMigrationReport {
  tournaments: number;
  tournamentEntries: number;
  systemAthletes: number;
  users: number;
  errors: string[];
}

const TOUR_LIST_COLLECTIONS = [
  "vsc_tournament_athletes",
  "vsc_tournament_team_athletes",
  "vsc_tournament_input_athletes",
  "vsc_tournament_team_input_athletes",
  "vsc_tournament_master_athletes",
  "vsc_tournament_team_master_athletes",
];
const INLINE_LIST_KEYS = ["athletes", "teamAthletes", "inputAthletes", "teamInputAthletes", "masterAthletes", "teamMasterAthletes"];

const listHasPrivate = (l: any) => Array.isArray(l) && l.some((a) => hasPrivateKeys(a));

export async function migratePrivateAthleteData(onProgress?: (msg: string) => void): Promise<PrivacyMigrationReport> {
  const report: PrivacyMigrationReport = { tournaments: 0, tournamentEntries: 0, systemAthletes: 0, users: 0, errors: [] };
  const log = (m: string) => onProgress?.(m);

  const saveTourEntries = async (tourId: string, entries: Record<string, AthletePrivate>) => {
    for (const [id, p] of Object.entries(entries)) {
      if (isEmptyPriv(p)) continue;
      await setDoc(doc(db, "vsc_tournament_private", tourId, "athletes", id), {
        idCard: (p.idCard || "").trim(), dob: p.dob || "", email: p.email || "",
      });
      report.tournamentEntries++;
    }
  };

  // 1. Danh sách VĐV của các giải (bộ sưu tập tách rời)
  for (const coll of TOUR_LIST_COLLECTIONS) {
    log(`Đang xử lý ${coll}...`);
    const snap = await getDocs(collection(db, coll));
    for (const d of snap.docs) {
      const list = d.data()?.list;
      if (!listHasPrivate(list)) continue;
      try {
        await saveTourEntries(d.id, extractPrivateEntries(list));
        await setDoc(doc(db, coll, d.id), { list: stripPrivateList(list) }, { merge: true });
        report.tournaments++;
      } catch (e: any) {
        report.errors.push(`${coll}/${d.id}: ${e?.code || e?.message}`);
      }
    }
  }

  // 2. Giải kiểu cũ: danh sách nằm ngay trong tài liệu giải / payloads
  log("Đang xử lý giải kiểu cũ...");
  const tours = await getDocs(collection(db, "tournaments"));
  for (const d of tours.docs) {
    const data: any = d.data();
    const patch: any = {};
    let entries: Record<string, AthletePrivate> = {};
    INLINE_LIST_KEYS.forEach((k) => {
      if (listHasPrivate(data[k])) {
        entries = { ...entries, ...extractPrivateEntries(data[k]) };
        patch[k] = stripPrivateList(data[k]);
      }
    });
    try {
      if (Object.keys(patch).length > 0) {
        await saveTourEntries(d.id, entries);
        await updateDoc(doc(db, "tournaments", d.id), patch);
        report.tournaments++;
      }
      const payloads = await getDocs(collection(db, "tournaments", d.id, "payloads"));
      for (const pd of payloads.docs) {
        const list = pd.data()?.list;
        if (!listHasPrivate(list)) continue;
        await saveTourEntries(d.id, extractPrivateEntries(list));
        await setDoc(doc(db, "tournaments", d.id, "payloads", pd.id), { list: stripPrivateList(list) }, { merge: true });
      }
    } catch (e: any) {
      report.errors.push(`tournaments/${d.id}: ${e?.code || e?.message}`);
    }
  }

  // 3. Giải Cup (versus)
  log("Đang xử lý giải Cup...");
  const versus = await getDocs(collection(db, "versus_tournaments"));
  for (const d of versus.docs) {
    const list = d.data()?.athletes;
    if (!listHasPrivate(list)) continue;
    try {
      const parentId = d.data()?.tournamentId || d.id;
      await saveTourEntries(parentId, extractPrivateEntries(list));
      if (parentId !== d.id) await saveTourEntries(d.id, extractPrivateEntries(list));
      await updateDoc(doc(db, "versus_tournaments", d.id), { athletes: stripPrivateList(list) });
      report.tournaments++;
    } catch (e: any) {
      report.errors.push(`versus_tournaments/${d.id}: ${e?.code || e?.message}`);
    }
  }

  // 4. VĐV hệ thống
  log("Đang xử lý VĐV hệ thống...");
  const athletes = await getDocs(collection(db, "vsc_system_athletes"));
  for (const d of athletes.docs) {
    const a: any = d.data();
    if (!hasPrivateKeys(a)) continue;
    try {
      if (!isEmptyPriv(a)) {
        await setDoc(doc(db, "vsc_athlete_private", d.id), { idCard: (a.idCard || "").trim(), dob: a.dob || "" });
      }
      await updateDoc(doc(db, "vsc_system_athletes", d.id), { idCard: deleteField(), dob: deleteField() });
      report.systemAthletes++;
    } catch (e: any) {
      report.errors.push(`vsc_system_athletes/${d.id}: ${e?.code || e?.message}`);
    }
  }

  // 5. Hồ sơ tài khoản
  log("Đang xử lý hồ sơ tài khoản...");
  const users = await getDocs(collection(db, "users"));
  for (const d of users.docs) {
    const u: any = d.data();
    if (!("cccd" in u) && !("birthDate" in u)) continue;
    try {
      if ((u.cccd || "").trim() || (u.birthDate || "").trim()) {
        await setDoc(doc(db, "vsc_user_private", d.id), { cccd: (u.cccd || "").trim(), birthDate: u.birthDate || "" }, { merge: true });
      }
      await updateDoc(doc(db, "users", d.id), { cccd: deleteField(), birthDate: deleteField() });
      report.users++;
    } catch (e: any) {
      report.errors.push(`users/${d.id}: ${e?.code || e?.message}`);
    }
  }

  log("Hoàn tất.");
  return report;
}
