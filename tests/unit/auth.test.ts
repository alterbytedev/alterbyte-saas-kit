import { describe, it, expect, vi, beforeEach } from "vitest";
import { getAuthUser } from "@/lib/server/auth";
import { auth } from "@/lib/server/better-auth";

vi.mock("@/lib/server/better-auth", () => ({
  auth: {
    api: {
      getSession: vi.fn(),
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
        role: "admin",
      },
    } as never);

    const user = await getAuthUser();
    expect(user).toEqual({
      id: "u1",
      email: "a@b.com",
      emailVerified: true,
      role: "admin",
    });
  });
});
