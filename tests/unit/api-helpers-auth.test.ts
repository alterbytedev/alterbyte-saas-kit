import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/server/auth", () => ({
  getAuthUser: vi.fn(),
}));

import { getAuthUser } from "@/lib/server/auth";
import { withAuthUser, withRole } from "@/lib/server/api-helpers";

const baseUser = {
  id: "cuuserplaceholder123456789",
  email: "t@example.com",
  emailVerified: true,
} as const;

describe("api-helpers auth wrappers", () => {
  beforeEach(() => {
    vi.mocked(getAuthUser).mockReset();
  });

  it("withAuthUser returns 401 when unauthenticated", async () => {
    vi.mocked(getAuthUser).mockResolvedValue(null);
    const handler = vi.fn();
    const wrapped = withAuthUser(handler);
    const res = await wrapped(new NextRequest("http://localhost/api/x"));
    expect(res.status).toBe(401);
    expect(handler).not.toHaveBeenCalled();
  });

  it("withAuthUser passes user to handler", async () => {
    const user = { ...baseUser, role: "user" as const };
    vi.mocked(getAuthUser).mockResolvedValue(user);
    const handler = vi.fn(async () => new Response("ok"));
    const wrapped = withAuthUser(handler);
    const req = new NextRequest("http://localhost/api/x");
    await wrapped(req);
    expect(handler).toHaveBeenCalledWith(req, user);
  });

  it("withRole returns 403 when role not allowed", async () => {
    const user = { ...baseUser, role: "user" as const };
    vi.mocked(getAuthUser).mockResolvedValue(user);
    const handler = vi.fn();
    const wrapped = withRole(["admin"], handler);
    const res = await wrapped(new NextRequest("http://localhost/api/x"));
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.error).toBe("Forbidden");
    expect(handler).not.toHaveBeenCalled();
  });

  it("withRole calls handler when role allowed", async () => {
    const user = { ...baseUser, role: "admin" as const };
    vi.mocked(getAuthUser).mockResolvedValue(user);
    const handler = vi.fn(async () => new Response("ok"));
    const wrapped = withRole(["admin"], handler);
    const req = new NextRequest("http://localhost/api/x");
    await wrapped(req);
    expect(handler).toHaveBeenCalledWith(req, user);
  });
});
