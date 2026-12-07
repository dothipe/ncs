import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { readFileSync } from "fs";
import { doc, setDoc, updateDoc, deleteDoc, getDoc, serverTimestamp } from "firebase/firestore";

const env = await initializeTestEnvironment({
  projectId: "demo-vsc",
  firestore: { rules: readFileSync(new URL("../firestore.rules", import.meta.url), "utf8"), host: "127.0.0.1", port: 8080 },
});
let pass = 0, fail = 0;
async function t(name, p) { try { await p; pass++; console.log("ok  ", name); } catch (e) { fail++; console.log("FAIL", name, e.message.split("\n")[0]); } }

const T = "tour-1";
await env.withSecurityRulesDisabled(async (c) => {
  const db = c.firestore();
  await setDoc(doc(db, "tournaments", T), { id: T, matchName: "Giai", creatorId: "owner", subAdmins: ["sub@x.com"], referees: ["ref@x.com"], viewCount: 3 });
  await setDoc(doc(db, "vsc_tournament_master_athletes", T), { list: [{ id: "a1", name: "A" }] });
  await setDoc(doc(db, "vsc_tournament_input_athletes", T), { list: [] });
  await setDoc(doc(db, "vsc_system_athletes", "VSC-1"), { id: "VSC-1", name: "A", email: "a@x.com", vscPoints: 50 });
  await setDoc(doc(db, "users", "u1"), { uid: "u1", email: "a@x.com", displayName: "A", role: "user" });
  await setDoc(doc(db, "vsc_pk_challenges", "pk1"), { challengerUid: "c1", status: "open" });
  await setDoc(doc(db, "vsc_system_clubs", "club1"), { id: "club1", name: "C", leaderId: "lead", members: [{ userId: "m1" }, { userId: "m2" }], pendingRequests: [] });
});
const anon = env.unauthenticatedContext().firestore();
const owner = env.authenticatedContext("owner", { email: "owner@x.com" }).firestore();
const sub = env.authenticatedContext("subu", { email: "sub@x.com" }).firestore();
const ref = env.authenticatedContext("refu", { email: "ref@x.com" }).firestore();
const u1 = env.authenticatedContext("u1", { email: "a@x.com" }).firestore();
const rnd = env.authenticatedContext("rnd", { email: "rnd@x.com" }).firestore();
const admin = env.authenticatedContext("adm", { email: "nahnatofficial@gmail.com" }).firestore();
const c1 = env.authenticatedContext("c1", { email: "c1@x.com" }).firestore();

// tournaments
await t("anon read tournament", assertSucceeds(getDoc(doc(anon, "tournaments", T))));
await t("anon cannot edit tournament", assertFails(updateDoc(doc(anon, "tournaments", T), { matchName: "hack" })));
await t("random user cannot edit tournament", assertFails(updateDoc(doc(rnd, "tournaments", T), { matchName: "hack" })));
await t("owner edits tournament", assertSucceeds(updateDoc(doc(owner, "tournaments", T), { matchName: "OK", updatedAt: serverTimestamp() })));
await t("subAdmin edits tournament", assertSucceeds(updateDoc(doc(sub, "tournaments", T), { location: "HN" })));
await t("referee edits monitor", assertSucceeds(updateDoc(doc(ref, "tournaments", T), { activeMonitorRoundIdx: 1 })));
await t("referee cannot add referees", assertFails(updateDoc(doc(ref, "tournaments", T), { referees: ["ref@x.com", "x@x.com"] })));
await t("anyone +1 view", assertSucceeds(updateDoc(doc(anon, "tournaments", T), { viewCount: 4 })));
await t("view jump blocked", assertFails(updateDoc(doc(anon, "tournaments", T), { viewCount: 9999 })));
await t("user self draw", assertSucceeds(updateDoc(doc(rnd, "tournaments", T), { drawnNumbers: { a1: 5 }, drawMethods: { a1: "self" }, updatedAt: serverTimestamp() })));
await t("create own tournament", assertSucceeds(setDoc(doc(rnd, "tournaments", "tour-2"), { id: "tour-2", matchName: "x", creatorId: "rnd" })));
await t("create as someone else blocked", assertFails(setDoc(doc(rnd, "tournaments", "tour-3"), { id: "tour-3", matchName: "x", creatorId: "owner" })));
await t("anon create blocked", assertFails(setDoc(doc(anon, "tournaments", "tour-4"), { id: "tour-4", matchName: "x" })));
await t("random delete blocked", assertFails(deleteDoc(doc(rnd, "tournaments", T))));
await t("admin edits any", assertSucceeds(updateDoc(doc(admin, "tournaments", T), { matchName: "Admin" })));

// decoupled
await t("anon cannot write scores", assertFails(setDoc(doc(anon, "vsc_tournament_input_athletes", T), { list: [] })));
await t("random cannot write scores", assertFails(setDoc(doc(rnd, "vsc_tournament_input_athletes", T), { list: [] })));
await t("referee writes scores", assertSucceeds(setDoc(doc(ref, "vsc_tournament_input_athletes", T), { list: [{ id: "a1" }] })));
await t("owner writes roster", assertSucceeds(setDoc(doc(owner, "vsc_tournament_athletes", T), { list: [{ id: "a1" }, { id: "a2" }] })));
await t("referee saves main scores", assertSucceeds(setDoc(doc(ref, "vsc_tournament_athletes", T), { list: [{ id: "a1", scores: { d1: 5 } }, { id: "a2" }] })));
await t("referee cannot shrink roster", assertFails(setDoc(doc(ref, "vsc_tournament_athletes", T), { list: [{ id: "a1" }] })));
await t("referee cannot add other fields", assertFails(setDoc(doc(ref, "vsc_tournament_athletes", T), { list: [{ id: "a1" }, { id: "a2" }], x: 1 })));
await t("random cannot save main scores", assertFails(setDoc(doc(rnd, "vsc_tournament_athletes", T), { list: [{ id: "a1" }, { id: "a2" }] })));
await env.withSecurityRulesDisabled(async (c) => setDoc(doc(c.firestore(), "vsc_tournament_master_athletes", "T-empty"), { list: [] }));
await env.withSecurityRulesDisabled(async (c) => setDoc(doc(c.firestore(), "tournaments", "T-empty"), { id: "T-empty", matchName: "Rỗng", creatorId: "owner" }));
await t("first athlete registers into empty list", assertSucceeds(setDoc(doc(rnd, "vsc_tournament_master_athletes", "T-empty"), { list: [{ id: "a1", name: "A" }] })));
await t("cannot add 2 at once into empty list", assertFails(setDoc(doc(u1, "vsc_tournament_master_athletes", "T-empty"), { list: [{ id: "a1", name: "A" }, { id: "b" }, { id: "c" }] })));
await t("user registers 1 athlete (append)", assertSucceeds(setDoc(doc(rnd, "vsc_tournament_master_athletes", T), { list: [{ id: "a1", name: "A" }, { id: "a2", name: "B" }] })));
await t("user cannot wipe registrations", assertFails(setDoc(doc(rnd, "vsc_tournament_master_athletes", T), { list: [] })));
await t("user cannot replace registrations", assertFails(setDoc(doc(rnd, "vsc_tournament_master_athletes", T), { list: [{ id: "zz" }, { id: "a2", name: "B" }, { id: "a3" }] })));
await t("user appends audit log", assertSucceeds(setDoc(doc(rnd, "vsc_tournament_audit_logs", T), { auditLog: "[x] new" })));

// system athletes
await t("owner of athlete edits profile", assertSucceeds(updateDoc(doc(u1, "vsc_system_athletes", "VSC-1"), { gearSlingName: "CNC" })));
await t("owner cannot raise own VSC points", assertFails(updateDoc(doc(u1, "vsc_system_athletes", "VSC-1"), { vscPoints: 9999 })));
await t("random cannot edit other athlete", assertFails(updateDoc(doc(rnd, "vsc_system_athletes", "VSC-1"), { name: "hack" })));
await t("random cannot delete athlete", assertFails(deleteDoc(doc(rnd, "vsc_system_athletes", "VSC-1"))));
await t("new athlete with 0 points", assertSucceeds(setDoc(doc(rnd, "vsc_system_athletes", "VSC-2"), { id: "VSC-2", name: "N", email: "rnd@x.com", vscPoints: 0 })));
await t("new athlete with points blocked", assertFails(setDoc(doc(rnd, "vsc_system_athletes", "VSC-3"), { id: "VSC-3", vscPoints: 500 })));
await t("admin sets points", assertSucceeds(updateDoc(doc(admin, "vsc_system_athletes", "VSC-1"), { vscPoints: 60 })));

// users
await t("user cannot self-grant isGlobalAdmin", assertFails(updateDoc(doc(u1, "users", "u1"), { isGlobalAdmin: true })));
await t("user cannot self-grant role admin", assertFails(updateDoc(doc(u1, "users", "u1"), { role: "admin" })));
await t("user edits own name", assertSucceeds(updateDoc(doc(u1, "users", "u1"), { displayName: "AA" })));
await t("user self-ban (anti-spam flow)", assertSucceeds(updateDoc(doc(u1, "users", "u1"), { isBanned: true })));
await t("user cannot unban", assertFails(updateDoc(doc(u1, "users", "u1"), { isBanned: false })));
await t("role-admin user can edit tournament", (async () => {
  await env.withSecurityRulesDisabled(async (c) => setDoc(doc(c.firestore(), "users", "boss"), { uid: "boss", email: "boss@x.com", displayName: "B", role: "admin" }));
  const boss = env.authenticatedContext("boss", { email: "boss@x.com" }).firestore();
  return assertSucceeds(updateDoc(doc(boss, "tournaments", T), { location: "SG" }));
})());

// PK
await t("random cannot set PK winner", assertFails(updateDoc(doc(rnd, "vsc_pk_challenges", "pk1"), { scores: { winnerUid: "rnd" }, status: "completed" })));
await t("challenger updates own PK", assertSucceeds(updateDoc(doc(c1, "vsc_pk_challenges", "pk1"), { title: "x" })));
await t("random accepts open PK as self", assertSucceeds(updateDoc(doc(rnd, "vsc_pk_challenges", "pk1"), { opponentUid: "rnd", opponentName: "R", status: "accepted", scores: {} })));
await t("opponent cannot confirm for challenger", assertFails(updateDoc(doc(rnd, "vsc_pk_challenges", "pk1"), { "scores.challengerConfirm": true })));

// clubs
await t("random cannot take over club", assertFails(updateDoc(doc(rnd, "vsc_system_clubs", "club1"), { leaderId: "rnd" })));
await t("random requests to join", assertSucceeds(updateDoc(doc(rnd, "vsc_system_clubs", "club1"), { pendingRequests: [{ userId: "rnd" }] })));
await t("random cannot add self as member", assertFails(updateDoc(doc(rnd, "vsc_system_clubs", "club1"), { members: [{ userId: "m1" }, { userId: "m2" }, { userId: "rnd" }] })));

// notifications & chat
await t("user cannot broadcast to all", assertFails(setDoc(doc(rnd, "vsc_notifications", "n1"), { recipientUid: "all", title: "x", message: "y" })));
await t("user notifies one person", assertSucceeds(setDoc(doc(rnd, "vsc_notifications", "n2"), { recipientUid: "u1", title: "x", message: "y" })));
await t("cannot post as someone else", assertFails(setDoc(doc(rnd, "vsc_rooms", "pk_lobby", "messages", "m1"), { senderUid: "u1", content: "x" })));
await t("post own message", assertSucceeds(setDoc(doc(rnd, "vsc_rooms", "pk_lobby", "messages", "m2"), { senderUid: "rnd", content: "x" })));
await t("cannot delete others message", assertFails(deleteDoc(doc(u1, "vsc_rooms", "pk_lobby", "messages", "m2"))));
await t("react to others message", assertSucceeds(updateDoc(doc(u1, "vsc_rooms", "pk_lobby", "messages", "m2"), { reactions: { "👍": ["u1"] } })));
await t("DM: create own chat", assertSucceeds(setDoc(doc(u1, "vsc_chats", "rnd_u1"), { participants: ["rnd", "u1"] })));
await t("DM: outsider cannot read", assertFails(getDoc(doc(c1, "vsc_chats", "rnd_u1"))));
await t("DM: send message", assertSucceeds(setDoc(doc(rnd, "vsc_chats", "rnd_u1", "messages", "x1"), { senderId: "rnd", text: "hi" })));

// versus cup
await t("create cup as self", assertSucceeds(setDoc(doc(owner, "versus_tournaments", "tour-versus-1"), { id: "tour-versus-1", creatorId: "owner", status: "group_stage" })));
await t("cannot create cup for others", assertFails(setDoc(doc(rnd, "versus_tournaments", "tour-versus-2"), { id: "tour-versus-2", creatorId: "owner" })));
await t("cup creator updates cup", assertSucceeds(updateDoc(doc(owner, "versus_tournaments", "tour-versus-1"), { status: "knockout" })));
await t("random cannot update cup", assertFails(updateDoc(doc(rnd, "versus_tournaments", "tour-versus-1"), { status: "completed" })));
await env.withSecurityRulesDisabled(async (c) => {
  const db = c.firestore();
  await setDoc(doc(db, "versus_tournaments", "tour-versus-old"), { id: "tour-versus-old", status: "group_stage" });
  await setDoc(doc(db, "tournaments", "tour-versus-old"), { id: "tour-versus-old", matchName: "Cup", creatorId: "owner", referees: ["ref@x.com"] });
});
await t("legacy cup: owner via tournament doc", assertSucceeds(updateDoc(doc(owner, "versus_tournaments", "tour-versus-old"), { status: "knockout" })));
await t("legacy cup: referee via tournament doc", assertSucceeds(updateDoc(doc(ref, "versus_tournaments", "tour-versus-old"), { athleteScores: { a: 1 } })));
await t("legacy cup: referee cannot take ownership", assertFails(updateDoc(doc(ref, "versus_tournaments", "tour-versus-old"), { creatorId: "refu" })));
await t("legacy cup: random denied", assertFails(updateDoc(doc(rnd, "versus_tournaments", "tour-versus-old"), { status: "x" })));

console.log(`\n${pass} passed, ${fail} failed`);
await env.cleanup();
process.exit(fail ? 1 : 0);
