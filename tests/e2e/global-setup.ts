import { execSync } from "node:child_process";

/** Tạo tài khoản, VĐV và CLB mẫu trên emulator trước khi chạy E2E. */
export default async function globalSetup() {
  execSync("npx tsx tests/e2e/seed.ts", {
    stdio: "inherit",
    env: { ...process.env, VSC_EMULATOR: "1" },
  });
}
