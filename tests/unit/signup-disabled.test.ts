// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

const { isSignupEnabled } = vi.hoisted(() => ({ isSignupEnabled: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/site-config", async (original) => ({
  ...(await original<object>()),
  isSignupEnabled,
}));

import { auth } from "@/lib/server/better-auth";

function signUp() {
  return auth.handler(
    new Request("http://localhost:3000/api/auth/sign-up/email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3000",
      },
      // Too short on purpose: an allowed request stops before the database.
      body: JSON.stringify({
        name: "A",
        email: "a@example.com",
        password: "x",
      }),
    }),
  );
}

describe("sign-up through /api/auth", () => {
  it("is refused when sign-up is turned off", async () => {
    isSignupEnabled.mockResolvedValue(false);
    expect((await signUp()).status).toBe(403);
  });

  it("is checked as usual when sign-up is on", async () => {
    isSignupEnabled.mockResolvedValue(true);
    expect((await signUp()).status).toBe(400);
  });
});
