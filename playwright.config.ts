import { loadEnvConfig } from "@next/env";
import { defineConfig, devices } from "@playwright/test";

// So e2e helpers (e.g. DB updates) see the same DATABASE_URL as `npm run dev`.
loadEnvConfig(process.cwd());

export default defineConfig({
  testDir: "./tests/e2e",
  // One worker avoids two specs hitting the same Next/DB concurrently (flaky signup/login).
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: process.env.CI ? [["github"], ["line"]] : "html",
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    // When true, your manual `npm run dev` must use E2E_SKIP_AUTH_RATE_LIMIT=1 or auth rate limits can block signup/login e2e.
    // When Playwright starts the server itself (nothing on :3000), `env` below always applies.
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: { ...process.env, E2E_SKIP_AUTH_RATE_LIMIT: "1" },
  },
});
