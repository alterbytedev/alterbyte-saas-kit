// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/report-error", () => ({ reportError: vi.fn() }));

const complete = { SMTP_HOST: "smtp.example.com", SMTP_USER: "u", SMTP_PASS: "p", SMTP_FROM: "noreply@acme.com" };

async function isReady(settings: Record<string, string>) {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", "production");
  for (const name of Object.keys(complete)) vi.stubEnv(name, settings[name] ?? "");
  return (await import("@/lib/server/email")).isEmailReady;
}

afterEach(() => vi.unstubAllEnvs());

it("a deployed site is only ready for email with every setting, also the sender", async () => {
  expect(await isReady(complete)).toBe(true);
  for (const name of Object.keys(complete)) {
    expect(await isReady({ ...complete, [name]: "" }), name).toBe(false);
  }
});
