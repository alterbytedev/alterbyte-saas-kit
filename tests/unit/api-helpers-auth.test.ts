import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const { getPermissions } = vi.hoisted(() => ({ getPermissions: vi.fn() }));
vi.mock("@/lib/server/permissions", () => ({ getPermissions }));

vi.mock("@/lib/server/auth", () => ({
  getAuthUser: vi.fn(),
}));

import { getAuthUser } from "@/lib/server/auth";
import {
  withAuthUser,
  withPermission,
} from "@/lib/server/api-helpers";

const baseUser = {
  id: "cuuserplaceholder123456789",
  email: "t@example.com",
  emailVerified: true,
  twoFactorEnabled: false,
  sessionId: "s1",
  superAdmin: false,
} as const;

describe("api-helpers auth wrappers", () => {
  beforeEach(() => {
    vi.mocked(getAuthUser).mockReset();
    getPermissions.mockReset().mockResolvedValue(["app:dashboard"]);
  });

  it("withAuthUser returns 401 when unauthenticated", async () => {
    vi.mocked(getAuthUser).mockResolvedValue(null);
    const handler = vi.fn();
    const wrapped = withAuthUser(handler);
    const res = await wrapped(new NextRequest("http://localhost/api/x"));
    expect(res.status).toBe(401);
    expect(handler).not.toHaveBeenCalled();
  });

  it("withAuthUser also passes the route context, such as { params }", async () => {
    vi.mocked(getAuthUser).mockResolvedValue(baseUser);
    const handler = vi.fn(async () => new Response("ok"));
    const context = { params: Promise.resolve({ id: "x" }) };
    const req = new NextRequest("http://localhost/api/x/x");
    await withAuthUser<Response, typeof context>(handler)(req, context);
    expect(handler).toHaveBeenCalledWith(req, expect.anything(), context);
  });

  it("withAuthUser passes user to handler", async () => {
    const user = baseUser;
    vi.mocked(getAuthUser).mockResolvedValue(user);
    const handler = vi.fn(async () => new Response("ok"));
    const wrapped = withAuthUser(handler);
    const req = new NextRequest("http://localhost/api/x");
    await wrapped(req);
    expect(handler).toHaveBeenCalledWith(req, user, undefined);
  });

  it("refuses a user who has not verified their email", async () => {
    vi.mocked(getAuthUser).mockResolvedValue({ ...baseUser, emailVerified: false });
    getPermissions.mockResolvedValue(["platform:users"]);
    const handler = vi.fn();
    const res = await withPermission(["platform:users"], handler)(new NextRequest("http://localhost/api/x"));
    expect(res.status).toBe(403);
    expect(handler).not.toHaveBeenCalled();
  });

  it("withPermission returns 403 when user lacks permission", async () => {
    const user = baseUser;
    vi.mocked(getAuthUser).mockResolvedValue(user);
    const handler = vi.fn();
    const wrapped = withPermission(["platform:users"], handler);
    const res = await wrapped(new NextRequest("http://localhost/api/x"));
    expect(res.status).toBe(403);
    expect(handler).not.toHaveBeenCalled();
  });

  it("withPermission calls handler when user has permission", async () => {
    const user = baseUser;
    getPermissions.mockResolvedValue(["platform:users"]);
    vi.mocked(getAuthUser).mockResolvedValue(user);
    const handler = vi.fn(async () => new Response("ok"));
    const wrapped = withPermission(["platform:users"], handler);
    const req = new NextRequest("http://localhost/api/x");
    await wrapped(req);
    expect(handler).toHaveBeenCalledWith(req, user, undefined);
  });

  it("withPermission mode any allows one of several permissions", async () => {
    const user = baseUser;
    vi.mocked(getAuthUser).mockResolvedValue(user);
    const handler = vi.fn(async () => new Response("ok"));
    const wrapped = withPermission(["platform:users", "app:dashboard"], handler, {
      mode: "any",
    });
    const req = new NextRequest("http://localhost/api/x");
    await wrapped(req);
    expect(handler).toHaveBeenCalledWith(req, user, undefined);
  });
});
