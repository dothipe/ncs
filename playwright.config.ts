import { defineConfig } from "@playwright/test";

// Kiểm thử giao diện (E2E) chạy trên Firebase Emulator.
// Chạy bằng: npm run test:e2e  (tự bật emulator, seed dữ liệu mẫu, bật app ở cổng 3000)
export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: /.*\.spec\.ts$/,
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 240_000,
  expect: { timeout: 15_000 },
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  globalSetup: "./tests/e2e/global-setup.ts",
  use: {
    baseURL: "http://127.0.0.1:3000/",
    viewport: { width: 1400, height: 900 },
    trace: "off",
    actionTimeout: 20_000,
  },
  webServer: {
    command: "npx vite --port 3000 --host 127.0.0.1",
    url: "http://127.0.0.1:3000/",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: { VITE_USE_FIREBASE_EMULATOR: "true" },
  },
});
