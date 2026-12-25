import { existsSync } from "node:fs";
import { loadEnvConfig } from "@next/env";
import { defineConfig, devices } from "@playwright/test";

// So e2e helpers (e.g. DB updates) see the same DATABASE_URL as `npm run dev`.
loadEnvConfig(process.cwd());

/** Both ways of docs/guide/single-sign-on.md. The fast one runs always. */
const sso: Record<string, string> =
  process.env.SSO_WAY === "oidc"
    ? { SSO_NAME: "Other website", SSO_ISSUER: "http://localhost:3999", SSO_CLIENT_ID: "app", SSO_CLIENT_SECRET: "only-for-this-test" }
    : { SSO_NAME: "Other website", SSO_LOGIN_URL: "http://localhost:3999/sso", SSO_JWKS_URL: "http://localhost:3999/jwks" };

/** The Python service, for systems.spec.ts. Without its packages that test is skipped. */
const PYTHON = "services/automation/.venv/bin/python";
const AUTOMATION_SECRET = "whsec_b25seSBmb3IgdGhlIGJyb3dzZXIgdGVzdHMgb2YgdGhpcw==";
const automation: Record<string, string> = existsSync(PYTHON) ? { AUTOMATION_URL: "http://localhost:3998", AUTOMATION_SECRET } : {};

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
  webServer: [
    {
      // The other website of sso.spec.ts.
      command: "npx tsx tests/e2e/other-website.mts",
      url: "http://localhost:3999/jwks",
      reuseExistingServer: false,
    },
    ...(automation.AUTOMATION_URL
      ? [
          {
            command: `${PYTHON} -m uvicorn main:app --app-dir services/automation --port 3998`,
            url: "http://localhost:3998/health",
            reuseExistingServer: false,
            env: { AUTOMATION_SECRET, APP_URL: "http://localhost:3000" },
          },
        ]
      : []),
    {
      command: "npm run dev",
      url: "http://localhost:3000",
      // When true, your manual server must be `npm run dev:e2e`, or auth rate limits can block signup/login e2e,
      // and needs `sso` below for sso.spec.ts.
      // When Playwright starts the server itself (nothing on :3000), `env` below always applies.
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      env: { ...(process.env as Record<string, string>), E2E_SKIP_AUTH_RATE_LIMIT: "1", ...sso, ...automation },
    },
  ],
});
