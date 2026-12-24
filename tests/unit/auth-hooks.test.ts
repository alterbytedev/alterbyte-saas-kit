// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const { isSignupAllowed, checkAuthRateLimit } = vi.hoisted(() => ({
  isSignupAllowed: vi.fn(),
  checkAuthRateLimit: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/rate-limit", () => ({ checkAuthRateLimit }));
vi.mock("@/lib/server/services/tenancy.service", async (original) => ({
  ...(await original<object>()),
  isSignupAllowed,
}));

import { auth } from "@/lib/server/better-auth";

function call(path: string, extra: object = {}) {
  return auth.handler(
    new Request(`http://localhost:3000/api/auth${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
      // Too short on purpose: an allowed sign-up stops before the database.
      body: JSON.stringify({ name: "A", email: "a@example.com", password: "x", ...extra }),
    })
  );
}

beforeEach(() => {
  isSignupAllowed.mockResolvedValue(true);
  checkAuthRateLimit.mockResolvedValue({});
});

describe("direct calls to /api/auth", () => {
  it("refuses sign-up when it is turned off", async () => {
    isSignupAllowed.mockResolvedValue(false);
    expect((await call("/sign-up/email")).status).toBe(403);
    expect(isSignupAllowed).toHaveBeenLastCalledWith("a@example.com");
  });

  it("checks sign-up as usual when it is on", async () => {
    expect((await call("/sign-up/email")).status).toBe(400);
  });

  it("refuses a name that is too long, at sign-up and later", async () => {
    const name = "n".repeat(101);
    for (const path of ["/sign-up/email", "/update-user"]) {
      const response = await call(path, { name });
      expect(response.status).toBe(400);
      expect(await response.text()).toContain("100 characters");
    }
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
