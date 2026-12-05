/**
 * Kiểm thử tích hợp: chạy CHÍNH code service của app (src/lib/*) trên Firebase Emulator
 * với firestore.rules hiện tại, đóng vai từng người dùng.
 *
 * Chạy:  npx firebase emulators:exec --only auth,firestore --project ncs-vscs-asia \
 *          "VSC_EMULATOR=1 npx tsx tests/app-flows.test.ts"
 */
const mem: Record<string, string> = {};
(globalThis as any).localStorage = {
  getItem: (k: string) => (k in mem ? mem[k] : null),
  setItem: (k: string, v: string) => { mem[k] = String(v); },
  removeItem: (k: string) => { delete mem[k]; },
  clear: () => { for (const k of Object.keys(mem)) delete mem[k]; },
};
(globalThis as any).window = (globalThis as any).window || { dispatchEvent: () => true, addEventListener: () => {} };
(globalThis as any).CustomEvent = (globalThis as any).CustomEvent || class { constructor(public type: string, public init?: any) {} };

const fb = await import("../src/firebase");
const svc = await import("../src/lib/firebaseService");
const chat = await import("../src/lib/chatService");
const notif = await import("../src/lib/notificationService");
const { auth, db, doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, addDoc, signOut } = fb;
const { createUserWithEmailAndPassword, signInWithEmailAndPassword } = await import("firebase/auth");
const { arrayUnion } = await import("firebase/firestore");

let pass = 0, fail = 0;
const results: string[] = [];
async function expectOk(name: string, fn: () => Promise<any>) {
  try { await fn(); pass++; results.push(`ok    ${name}`); }
  catch (e: any) { fail++; results.push(`FAIL  ${name}: ${e?.code || ""} ${e?.message}`); }
}
async function expectDenied(name: string, fn: () => Promise<any>) {
  try { await fn(); fail++; results.push(`FAIL  ${name}: lẽ ra phải bị chặn`); }
  catch (e: any) {
    if (/permission/i.test(String(e?.code || "") + String(e?.message || ""))) { pass++; results.push(`ok    ${name} (bị chặn đúng)`); }
    else { fail++; results.push(`FAIL  ${name}: lỗi khác ${e?.code} ${e?.message}`); }
  }
}

const users: Record<string, { uid: string; email: string }> = {};
async function as(key: string) {
  if (auth.currentUser) await signOut(auth);
  if (key === "anon") return;
  const email = key === "admin" ? "nahnatofficial@gmail.com" : `${key}@test.vn`;
  try {
    const c = await createUserWithEmailAndPassword(auth, email, "secret123");
    users[key] = { uid: c.user.uid, email };
    await svc.createUserProfile(c.user.uid, email, key);
  } catch {
    const c = await signInWithEmailAndPassword(auth, email, "secret123");
    users[key] = { uid: c.user.uid, email };
  }
}

// Tạo sẵn tài khoản
for (const k of ["admin", "owner", "sub", "ref", "ath", "ath2", "rnd"]) await as(k);

// ========== HỒ SƠ NGƯỜI DÙNG ==========
await as("ath");
await expectOk("Người dùng sửa tên hiển thị", () => svc.updateUserProfile(users.ath.uid, { displayName: "VĐV Một" }));
await expectDenied("Người dùng tự cấp isGlobalAdmin", () => updateDoc(doc(db, "users", users.ath.uid), { isGlobalAdmin: true }));
await expectDenied("Người dùng tự đổi role admin", () => updateDoc(doc(db, "users", users.ath.uid), { role: "admin" }));

// ========== VĐV HỆ THỐNG ==========
await as("ath");
await expectOk("VĐV tự đăng ký hồ sơ hệ thống (saveVscSystemAthletes)", () =>
  svc.saveVscSystemAthletes([{ id: "VSC-0001", name: "VĐV Một", team: "Tự Do", email: users.ath.email, scores: {}, vscPoints: 0 } as any]));
await as("ath2");
await expectOk("VĐV thứ 2 đăng ký trong khi máy chỉ có danh sách cũ (không xoá VĐV khác)", () =>
  svc.saveVscSystemAthletes([{ id: "VSC-0002", name: "VĐV Hai", team: "Tự Do", email: users.ath2.email, scores: {}, vscPoints: 0 } as any]));
await expectOk("Danh sách VĐV vẫn còn đủ 2 người", async () => {
  const list = await svc.getVscSystemAthletes();
  if (list.length !== 2) throw new Error(`còn ${list.length} VĐV`);
});
await as("ath");
await expectOk("VĐV sửa thông số ná của chính mình", async () => {
  const list = await svc.getVscSystemAthletes();
  await svc.saveVscSystemAthletes(list.map((a) => a.id === "VSC-0001" ? { ...a, gearSlingName: "CNC" } : a));
});
await expectDenied("VĐV tự cộng điểm VSC", () => updateDoc(doc(db, "vsc_system_athletes", "VSC-0001"), { vscPoints: 999 }));
await expectDenied("VĐV sửa hồ sơ người khác", () => updateDoc(doc(db, "vsc_system_athletes", "VSC-0002"), { name: "hack" }));
await as("admin");
await expectOk("Admin chỉnh điểm VSC (includeVscPoints)", async () => {
  const list = await svc.getVscSystemAthletes();
  await svc.saveVscSystemAthletes(list.map((a) => a.id === "VSC-0001" ? { ...a, vscPoints: 100 } : a), { includeVscPoints: true });
  const s = await getDoc(doc(db, "vsc_system_athletes", "VSC-0001"));
  if (s.data()?.vscPoints !== 100) throw new Error("điểm chưa đổi");
});

// ========== GIẢI ĐẤU ==========
await as("owner");
let T = "";
await expectOk("Chủ giải tạo giải (createOnlineTournament)", async () => {
  T = await svc.createOnlineTournament("Giải Test", users.owner.uid, users.owner.email, {
    competitionMode: "individual", shotsCount: 10, teamShotsCount: 10,
    distances: [{ id: "d1", distance: "10 Met", multiplier: 10 }], teamDistances: [],
    athletes: [], teamAthletes: [], inputAthletes: [], teamInputAthletes: [], masterAthletes: [],
    referees: [users.ref.email], subAdmins: [users.sub.email],
  } as any);
});
const ath1 = { id: "VSC-0001", name: "VĐV Một", team: "A", scores: { d1: Array(10).fill(false) } };
const ath2 = { id: "VSC-0002", name: "VĐV Hai", team: "B", scores: { d1: Array(10).fill(false) } };
await expectOk("Chủ giải thêm VĐV + sửa cấu hình", () =>
  svc.updateOnlineTournament(T, { matchName: "Giải Test 2", athletes: [ath1], masterAthletes: [ath1] } as any, true));
await as("sub");
await expectOk("Sub-admin sửa địa điểm", () => svc.updateOnlineTournament(T, { location: "Hà Nội" } as any, true));
await as("ref");
await expectOk("Trọng tài nhập điểm (inputAthletes)", () =>
  svc.updateOnlineTournament(T, { inputAthletes: [{ ...ath1, scores: { d1: [true, true, false, ...Array(7).fill(false)] } }] } as any, true));
await expectOk("2 trọng tài chấm 2 VĐV cùng lúc: không mất điểm của nhau", async () => {
  // Máy trọng tài nhận dữ liệu từ server (base)
  const unsub = svc.subscribeToTournamentDoc(T, () => {});
  await new Promise((r) => setTimeout(r, 1500));
  const s0 = await getDoc(doc(db, "vsc_tournament_input_athletes", T));
  const base = s0.data()?.list || [];
  const a2 = { id: "VSC-0002", name: "VĐV Hai", team: "B", scores: { d1: Array(10).fill(false) } };
  // Trọng tài B (máy khác) đã kịp lưu điểm VĐV Hai lên server
  const fromB = [...base.filter((a: any) => a.id !== "VSC-0002"), { ...a2, scores: { d1: [true, true, true, true, ...Array(6).fill(false)] } }];
  await setDoc(doc(db, "vsc_tournament_input_athletes", T), { list: fromB });
  // Trọng tài A (máy này, vẫn đang cầm danh sách cũ) chấm thêm VĐV Một
  const fromA = base.map((a: any) => a.id === "VSC-0001" ? { ...a, scores: { d1: [true, true, true, ...Array(7).fill(false)] } } : a);
  await svc.updateOnlineTournament(T, { inputAthletes: fromA } as any, true);
  unsub();
  const list = (await getDoc(doc(db, "vsc_tournament_input_athletes", T))).data()?.list || [];
  const hits = (id: string) => (list.find((a: any) => a.id === id)?.scores?.d1 || []).filter(Boolean).length;
  if (hits("VSC-0001") !== 3) throw new Error(`VĐV Một còn ${hits("VSC-0001")} điểm trúng`);
  if (hits("VSC-0002") !== 4) throw new Error(`VĐV Hai còn ${hits("VSC-0002")} điểm trúng (bị ghi đè)`);
});
await expectOk("Trọng tài đổi vòng đang chiếu (activeMonitor*)", () =>
  svc.updateOnlineTournament(T, { activeMonitorRoundIdx: 0, activeMonitorSquad: 1, activeMonitorEnv: "individual" } as any, true));
await expectDenied("Trọng tài tự thêm trọng tài khác", () => svc.updateOnlineTournament(T, { referees: [users.ref.email, "x@x.vn"] } as any, true));
await expectDenied("Trọng tài sửa danh sách VĐV", () => svc.updateOnlineTournament(T, { athletes: [] } as any, true));
await as("ath2");
await expectOk("VĐV tự đăng ký vào giải (thêm 1 vào masterAthletes)", () =>
  svc.updateOnlineTournament(T, { masterAthletes: [ath1, ath2] } as any, true));
await expectOk("VĐV tự bốc thăm số báo danh", () =>
  svc.updateOnlineTournament(T, { drawnNumbers: { "VSC-0002": 7 }, drawMethods: { "VSC-0002": "self" } } as any, true));
await expectOk("VĐV ghi nhật ký (auditLog)", async () => {
  const s = await getDoc(doc(db, "vsc_tournament_audit_logs", T));
  const cur = s.exists() ? s.data().auditLog : "";
  await svc.updateOnlineTournament(T, { auditLog: "[test] VĐV Hai tự đăng ký\n" + cur } as any, true);
});
await expectDenied("VĐV tự nhập điểm", () => svc.updateOnlineTournament(T, { inputAthletes: [] } as any, true));
await expectDenied("VĐV xoá danh sách đăng ký", () => svc.updateOnlineTournament(T, { masterAthletes: [] } as any, true));
await expectDenied("VĐV đổi tên giải", () => svc.updateOnlineTournament(T, { matchName: "hack" } as any, true));
await expectDenied("VĐV xoá giải", () => deleteDoc(doc(db, "tournaments", T)));
await as("anon");
await expectOk("Khán giả xem giải", async () => {
  const s = await getDoc(doc(db, "tournaments", T));
  if (!s.exists()) throw new Error("không đọc được");
});
await expectOk("Khán giả tăng lượt xem", async () => {
  const s = await getDoc(doc(db, "tournaments", T));
  await svc.updateOnlineTournament(T, { viewCount: (s.data()?.viewCount || 0) + 1 } as any, true);
});
await expectDenied("Khán giả sửa điểm", () => setDoc(doc(db, "vsc_tournament_input_athletes", T), { list: [] }));
await as("rnd");
await expectOk("Người dùng khác tạo giải của riêng mình", async () => {
  const id = await svc.createOnlineTournament("Giải của rnd", users.rnd.uid, users.rnd.email, {
    competitionMode: "individual", shotsCount: 10, teamShotsCount: 10, distances: [], teamDistances: [],
    athletes: [], teamAthletes: [], inputAthletes: [], teamInputAthletes: [], masterAthletes: [],
  } as any);
  await svc.updateOnlineTournament(id, { location: "HCM" } as any, true);
});
await as("admin");
await expectOk("Admin sửa giải bất kỳ", () => svc.updateOnlineTournament(T, { location: "Đà Nẵng" } as any, true));
await as("owner");
await expectDenied("Người khác xoá giải", async () => { await as("rnd"); await deleteDoc(doc(db, "tournaments", T)); });
await as("owner");
await expectOk("Chủ giải xoá giải", () => deleteDoc(doc(db, "tournaments", T)));

// ========== HÀM GHÉP ĐIỂM (unit) ==========
await expectOk("mergeScoreLists: 2 trọng tài sửa 2 cự ly khác nhau của cùng 1 VĐV", async () => {
  const base = [{ id: "x", scores: { d1: [false, false], d2: [false, false] } }];
  const server = [{ id: "x", scores: { d1: [true, true], d2: [false, false] } }];
  const local = [{ id: "x", scores: { d1: [false, false], d2: [true, false] } }];
  const m = svc.mergeScoreLists(server, local, base);
  if (JSON.stringify(m[0].scores) !== JSON.stringify({ d1: [true, true], d2: [true, false] })) throw new Error(JSON.stringify(m));
});
await expectOk("mergeScoreLists: giữ VĐV máy khác vừa thêm, bỏ VĐV máy này vừa xoá", async () => {
  const base = [{ id: "a" }, { id: "b" }];
  const server = [{ id: "a" }, { id: "b" }, { id: "c" }];
  const local = [{ id: "a" }];
  const ids = svc.mergeScoreLists(server, local, base).map((x: any) => x.id).join(",");
  if (ids !== "a,c") throw new Error(ids);
});
await expectOk("mergeScoreLists: sửa lại điểm (đúng -> trượt) vẫn được ghi", async () => {
  const base = [{ id: "x", scores: { d1: [true] } }];
  const server = [{ id: "x", scores: { d1: [true] } }];
  const local = [{ id: "x", scores: { d1: [false] } }];
  const m = svc.mergeScoreLists(server, local, base);
  if (m[0].scores.d1[0] !== false) throw new Error(JSON.stringify(m));
});

// ========== CLB ==========
await as("owner");
let C = "";
await expectOk("Tạo CLB (createSystemClub)", async () => {
  C = await svc.createSystemClub("CLB Test", "", "Hà Nội", users.owner.uid, "Chủ", users.owner.email);
});
await as("ath");
await expectOk("VĐV xin vào CLB (requestToJoinClub)", () => svc.requestToJoinClub(C, users.ath.uid, "VSC-0001", "VĐV Một", users.ath.email));
await as("owner");
await expectOk("Trưởng CLB duyệt (handleClubJoinRequest)", () => svc.handleClubJoinRequest(C, users.ath.uid, "approve"));
await as("ath");
await expectOk("Thành viên rời CLB (leaveClub)", () => svc.leaveClub(C, users.ath.uid));
await as("rnd");
await expectDenied("Người ngoài chiếm quyền trưởng CLB", () => updateDoc(doc(db, "vsc_system_clubs", C), { leaderId: users.rnd.uid }));

// ========== CHAT PHÒNG ==========
await as("ath");
let M = "";
await expectOk("Gửi tin nhắn phòng (sendChatMessage)", async () => {
  await svc.sendChatMessage({ roomId: "pk_lobby", senderUid: users.ath.uid, senderName: "VĐV Một", content: "Xin chào" } as any);
  const s = await getDocs(collection(db, "vsc_rooms", "pk_lobby", "messages"));
  M = s.docs[0].id;
});
await as("ath2");
await expectOk("Thả cảm xúc (toggleMessageReaction)", () => svc.toggleMessageReaction("pk_lobby", M, "👍", users.ath2.uid));
await expectDenied("Xoá tin của người khác", () => deleteDoc(doc(db, "vsc_rooms", "pk_lobby", "messages", M)));
await as("ath");
await expectOk("Xoá tin của mình (deleteChatMessage)", () => svc.deleteChatMessage("pk_lobby", M));

// ========== TIN NHẮN RIÊNG + THÔNG BÁO ==========
await as("ath");
await expectOk("Mở hội thoại riêng + gửi tin (chatService)", async () => {
  const cid = await chat.getOrCreateChat(users.ath.uid, users.ath2.uid);
  await chat.sendDirectMessage(cid, users.ath.uid, users.ath2.uid, "chào bạn");
});
await expectOk("Gửi thông báo cho 1 người (sendNotification)", async () => { if (!(await notif.sendNotification(users.ath2.uid, "system", "Tiêu đề", "Nội dung"))) throw new Error("sendNotification trả về false"); });
await expectDenied("Người dùng thường gửi thông báo toàn hệ thống", () =>
  addDoc(collection(db, "vsc_notifications"), { recipientUid: "all", title: "x", message: "y" }));
await as("ath2");
await expectOk("Người nhận đọc tin riêng", async () => {
  const cid = chat.getChatId(users.ath.uid, users.ath2.uid);
  await chat.markChatAsRead(cid, users.ath2.uid);
});
await as("rnd");
await expectDenied("Người ngoài đọc hội thoại riêng", () => getDoc(doc(db, "vsc_chats", chat.getChatId(users.ath.uid, users.ath2.uid))));

// ========== SOLO PK (VĐV tự chấm, xác nhận chéo, cược điểm VSC) ==========
const pk = await import("../src/lib/pkSettlement");
const { writeBatch, arrayRemove } = await import("firebase/firestore");
const pts = async (id: string) => Number((await getDoc(doc(db, "vsc_system_athletes", id))).data()?.vscPoints || 0);
await as("admin");
await updateDoc(doc(db, "vsc_system_athletes", "VSC-0001"), { vscPoints: 100 });
await updateDoc(doc(db, "vsc_system_athletes", "VSC-0002"), { vscPoints: 5 });

await as("ath");
let P = "";
await expectOk("VĐV tạo kèo PK cược 10 VSC", async () => {
  const r = await addDoc(collection(db, "vsc_pk_challenges"), {
    type: "solo_1v1", title: "PK test", rules: "", dateTime: "", location: "", status: "open",
    challengerUid: users.ath.uid, challengerName: "VĐV Một", challengerAthleteId: "VSC-0001",
    setsCount: 3, shotsPerSet: 5, winMechanism: "by_sets", vscWager: 10, createdAt: new Date().toISOString(),
  });
  P = r.id;
});
const P_ref = () => doc(db, "vsc_pk_challenges", P);
await as("rnd");
await expectOk("Người khác xin tham gia (joinRequests + joinRequestUids)", () =>
  updateDoc(P_ref(), { joinRequests: arrayUnion({ uid: users.rnd.uid, name: "R", requestedAt: "x" }), joinRequestUids: arrayUnion(users.rnd.uid) }));
await expectDenied("Người khác ghi tên người khác vào danh sách xin", () =>
  updateDoc(P_ref(), { joinRequestUids: arrayUnion("someone-else") }));
await as("ath2");
await expectOk("VĐV Hai xin tham gia", () =>
  updateDoc(P_ref(), { joinRequests: arrayUnion({ uid: users.ath2.uid, name: "VĐV Hai", athleteId: "VSC-0002", requestedAt: "x" }), joinRequestUids: arrayUnion(users.ath2.uid) }));
await as("ath");
await expectDenied("Chủ kèo gán người KHÔNG xin tham gia làm đối thủ", () => updateDoc(P_ref(), {
  opponentUid: users.sub.uid, opponentName: "S", opponentAthleteId: "", status: "accepted" }));
const freshScores = { challengerScores: [0, 0, 0], opponentScores: [0, 0, 0], challengerShots: "[]", opponentShots: "[]", challengerConfirm: false, opponentConfirm: false };
await expectOk("Chủ kèo duyệt VĐV Hai", () => updateDoc(P_ref(), {
  opponentUid: users.ath2.uid, opponentName: "VĐV Hai", opponentAvatar: "", opponentAthleteId: "VSC-0002", status: "accepted", scores: freshScores }));
await expectDenied("Chủ kèo đổi mức cược sau khi đã có đối thủ", () => updateDoc(P_ref(), { vscWager: 500 }));
await expectOk("Chủ kèo chấm điểm (VĐV Một thắng 2 hiệp)", () => updateDoc(P_ref(), {
  "scores.challengerScores": [5, 4, 1], "scores.opponentScores": [3, 2, 4], status: "ongoing" }));
await expectDenied("Chủ kèo tự bấm xác nhận thay đối thủ", () => updateDoc(P_ref(), { "scores.opponentConfirm": true }));
await expectDenied("Chủ kèo tự đặt trạng thái hoàn thành khi đối thủ chưa xác nhận", () =>
  updateDoc(P_ref(), { "scores.challengerConfirm": true, status: "completed" }));
await expectOk("Chủ kèo xác nhận phần của mình", () => updateDoc(P_ref(), { "scores.challengerConfirm": true }));
await expectDenied("Quyết toán khi trận chưa hoàn thành", async () => {
  const r = await pk.settlePkWager(P);
  if (r.status === "skipped") throw new Error("permission-denied (skipped: " + r.reason + ")");
});
await as("ath2");
await expectOk("Đối thủ xác nhận -> trận hoàn thành", () => updateDoc(P_ref(), { "scores.opponentConfirm": true, status: "completed", completedAt: new Date().toISOString() }));
await expectDenied("Đối thủ (người thua) khai gian mình thắng khi quyết toán", async () => {
  const b = writeBatch(db);
  b.set(doc(db, "vsc_pk_settlements", P), { challengeId: P, winnerAthleteId: "VSC-0002", loserAthleteId: "VSC-0001", wager: 10, createdBy: users.ath2.uid });
  b.update(doc(db, "vsc_system_athletes", "VSC-0002"), { vscPoints: 15, lastPkSettlement: P });
  b.update(doc(db, "vsc_system_athletes", "VSC-0001"), { vscPoints: 90, lastPkSettlement: P });
  await b.commit();
});
await expectDenied("Sửa điểm sau khi trận đã hoàn thành", () => updateDoc(P_ref(), { "scores.opponentScores": [9, 9, 9] }));
await expectOk("Quyết toán đúng (settlePkWager): VĐV Một +10, VĐV Hai 5 -> 0", async () => {
  const r = await pk.settlePkWager(P);
  if (r.status !== "settled") throw new Error(JSON.stringify(r));
  const [a, b] = [await pts("VSC-0001"), await pts("VSC-0002")];
  if (a !== 110 || b !== 0) throw new Error(`điểm sau quyết toán: ${a}, ${b}`);
});
await as("ath");
await expectOk("Quyết toán lần 2 không cộng thêm (idempotent)", async () => {
  const r = await pk.settlePkWager(P);
  if (r.status !== "already_settled") throw new Error(JSON.stringify(r));
  if ((await pts("VSC-0001")) !== 110) throw new Error("bị cộng 2 lần");
});
await expectDenied("Tự cộng điểm bằng phiếu quyết toán cũ", () =>
  updateDoc(doc(db, "vsc_system_athletes", "VSC-0001"), { vscPoints: 120, lastPkSettlement: P }));
await as("rnd");
await expectDenied("Người ngoài sửa kết quả PK", () => updateDoc(P_ref(), { "scores.challengerScores": [0, 0, 0] }));
await expectOk("getPkOutcome: tính theo tổng điểm", async () => {
  const o = pk.getPkOutcome({ winMechanism: "by_total_points", scores: { challengerScores: [5, 0, 0], opponentScores: [2, 2, 2] } } as any);
  if (o !== -1) throw new Error(String(o));
});

// ========== DỌN DẸP ==========
await signOut(auth);
console.log(results.join("\n"));
console.log(`\n${pass} đạt, ${fail} lỗi`);
process.exit(fail ? 1 : 0);
