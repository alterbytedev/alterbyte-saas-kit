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

  it("getAuthUser passes through unknown role names for dynamic RBAC", async () => {
    vi.mocked(auth.api.getSession).mockResolvedValue({
      session: { id: "sess-1" },
      user: {
        id: "u1",
        email: "a@b.com",
        emailVerified: true,
        role: "legacy-unknown-role",
      },
    } as never);

    const user = await getAuthUser();
    // Dynamic RBAC: unknown roles pass through; permission checks will return empty (safe)
    expect(user?.role).toBe("legacy-unknown-role");
  });

  it("getAuthUser maps session user fields", async () => {
    vi.mocked(auth.api.getSession).mockResolvedValue({
      session: { id: "sess-1" },
      user: {
        id: "u1",
        email: "a@b.com",
        emailVerified: true,
        role: "admin",
      },
    } as never);

    const user = await getAuthUser();
    expect(user).toEqual({
      id: "u1",
      email: "a@b.com",
      emailVerified: true,
      role: "admin",
      sessionId: "sess-1",
    });
  });

  it("getAuthUser signs out and returns null when getSession throws", async () => {
    vi.mocked(auth.api.getSession).mockRejectedValue(new Error("P2022"));
    vi.mocked(auth.api.signOut).mockResolvedValue({ success: true } as never);

    const user = await getAuthUser();

    expect(user).toBeNull();
    expect(auth.api.signOut).toHaveBeenCalledTimes(1);
  });
});
