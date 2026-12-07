// Tạo tài khoản + hồ sơ VĐV mẫu trên Firebase Emulator cho kiểm thử giao diện.
const mem: Record<string, string> = {};
(globalThis as any).localStorage = { getItem: (k: string) => (k in mem ? mem[k] : null), setItem: (k: string, v: string) => { mem[k] = String(v); }, removeItem: (k: string) => { delete mem[k]; }, clear: () => {} };
(globalThis as any).window = (globalThis as any).window || { dispatchEvent: () => true, addEventListener: () => {} };
(globalThis as any).CustomEvent = (globalThis as any).CustomEvent || class { constructor(public type: string, public init?: any) {} };
const fb = await import("../../src/firebase");
const svc = await import("../../src/lib/firebaseService");
const { auth, signOut } = fb;
const { createUserWithEmailAndPassword, signInWithEmailAndPassword } = await import("firebase/auth");
const ATH = [
  ["ath1", "Nguyễn Văn An", "CLB Sói"], ["ath2", "Trần Bình", "CLB Sói"], ["ath3", "Lê Cường", "CLB Thỏ"],
  ["ath4", "Phạm Dũng", "CLB Thỏ"], ["ath5", "Hoàng Em", "CLB Hổ"], ["ath6", "Vũ Phong", "CLB Hổ"],
];
async function login(key: string, name: string) {
  if (auth.currentUser) await signOut(auth);
  const email = key === "admin" ? "nahnatofficial@gmail.com" : `${key}@test.vn`;
  try { const c = await createUserWithEmailAndPassword(auth, email, "secret123"); await svc.createUserProfile(c.user.uid, email, name); return c.user; }
  catch { return (await signInWithEmailAndPassword(auth, email, "secret123")).user; }
}
await login("admin", "Admin");
await login("btc", "Ban Tổ Chức");
await login("ref", "Trọng Tài");
for (const [i, [k, name, club]] of ATH.entries()) {
  const u = await login(k, name);
  await svc.saveVscSystemAthletes([{ id: `VSC-T00${i + 1}`, name, team: club, email: u.email, scores: {}, vscPoints: 0, gender: "male" } as any]);
}
await login("admin", "Admin");
const list = await svc.getVscSystemAthletes();
await svc.saveVscSystemAthletes(list.map((a: any) => ({ ...a, vscPoints: 100 })), { includeVscPoints: true });
console.log("seeded", (await svc.getVscSystemAthletes()).map((a: any) => `${a.id}:${a.name}:${a.vscPoints}`).join(", "));
process.exit(0);
