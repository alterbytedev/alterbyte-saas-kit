// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const { isSignupEnabled, checkAuthRateLimit } = vi.hoisted(() => ({
  isSignupEnabled: vi.fn(),
  checkAuthRateLimit: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/rate-limit", () => ({ checkAuthRateLimit }));
vi.mock("@/lib/server/site-config", async (original) => ({
  ...(await original<object>()),
  isSignupEnabled,
}));

import { auth } from "@/lib/server/better-auth";

function call(path: string) {
  return auth.handler(
    new Request(`http://localhost:3000/api/auth${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
      // Too short on purpose: an allowed sign-up stops before the database.
      body: JSON.stringify({ name: "A", email: "a@example.com", password: "x" }),
    })
  );
}

beforeEach(() => {
  isSignupEnabled.mockResolvedValue(true);
  checkAuthRateLimit.mockResolvedValue({});
});

describe("direct calls to /api/auth", () => {
  it("refuses sign-up when it is turned off", async () => {
    isSignupEnabled.mockResolvedValue(false);
    expect((await call("/sign-up/email")).status).toBe(403);
  });

  it("checks sign-up as usual when it is on", async () => {
    expect((await call("/sign-up/email")).status).toBe(400);
  });

  it.each(["/sign-in/email", "/sign-up/email", "/request-password-reset", "/send-verification-email"])(
    "stops %s after too many attempts",
    async (path) => {
      checkAuthRateLimit.mockResolvedValue({ error: "Too many attempts." });
      expect((await call(path)).status).toBe(429);
      expect(checkAuthRateLimit).toHaveBeenLastCalledWith(path, expect.any(Headers), "a@example.com");
    }
  );
});
