import { describe, it, expect, vi, beforeEach } from "vitest";
import { getAuthUser } from "@/lib/server/auth";
import { auth } from "@/lib/server/better-auth";

// Without this the test writes to the error log of the local database.
vi.mock("@/lib/server/services/error.service", () => ({ recordError: vi.fn() }));
vi.mock("@/lib/server/better-auth", () => ({
  auth: {
    api: {
      getSession: vi.fn(),
      signOut: vi.fn(),
    },
  },
}));

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers()),
}));

describe("Auth (Better Auth)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("getAuthUser returns null when session is missing", async () => {
    vi.mocked(auth.api.getSession).mockResolvedValue(null);
    const user = await getAuthUser();
    expect(user).toBeNull();
  });

  it("getAuthUser maps session user fields", async () => {
    vi.mocked(auth.api.getSession).mockResolvedValue({
      session: { id: "sess-1" },
      user: {
        id: "u1",
        email: "a@b.com",
        emailVerified: true,
        superAdmin: true,
      },
    } as never);

    const user = await getAuthUser();
    expect(user).toEqual({
      id: "u1",
      email: "a@b.com",
      emailVerified: true,
      superAdmin: true,
      twoFactorEnabled: false,
      sessionId: "sess-1",
    });
  });

  it("makes nobody super admin unless the session says exactly so", async () => {
    const user = { id: "u1", email: "a@b.com", emailVerified: true };
    for (const superAdmin of [undefined, null, "true", 1]) {
      vi.mocked(auth.api.getSession).mockResolvedValue({ session: { id: "s" }, user: { ...user, superAdmin } } as never);
      expect((await getAuthUser())?.superAdmin).toBe(false);
    }
  });

  it("getAuthUser signs out and returns null when getSession throws", async () => {
    vi.mocked(auth.api.getSession).mockRejectedValue(new Error("P2022"));
    vi.mocked(auth.api.signOut).mockResolvedValue({ success: true } as never);

    const user = await getAuthUser();

    expect(user).toBeNull();
    expect(auth.api.signOut).toHaveBeenCalledTimes(1);
  });
});
