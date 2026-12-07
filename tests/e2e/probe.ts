const mem: Record<string, string> = {};
(globalThis as any).localStorage = { getItem: (k: string) => (k in mem ? mem[k] : null), setItem: (k: string, v: string) => { mem[k] = String(v); }, removeItem: () => {}, clear: () => {} };
(globalThis as any).window = { dispatchEvent: () => true, addEventListener: () => {} };
(globalThis as any).CustomEvent = class { constructor(public type: string) {} };
const fb = await import("../../src/firebase");
const { signInWithEmailAndPassword } = await import("firebase/auth");
const { doc, setDoc, getDoc } = fb;
await signInWithEmailAndPassword(fb.auth, "ref@test.vn", "secret123");
const T = process.argv[2];
for (const c of ["vsc_tournament_athletes", "vsc_tournament_team_athletes", "vsc_tournament_input_athletes", "vsc_tournament_team_input_athletes", "vsc_tournament_master_athletes", "vsc_tournament_clubs", "vsc_tournament_audit_logs"]) {
  const s = await getDoc(doc(fb.db, c, T));
  try { await setDoc(doc(fb.db, c, T), s.exists() ? s.data() : (c.includes("audit") ? { auditLog: "x" } : { list: [] })); console.log("OK  ", c, s.exists()); }
  catch (e: any) { console.log("DENY", c, s.exists(), String(e.message).slice(0, 80)); }
}
process.exit(0);
