// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = Record<string, unknown>;
const { db, jar, reset, setting } = vi.hoisted(() => ({
  db: { user: [], session: [], account: [], verification: [] } as Record<string, Row[]>,
  jar: new Map<string, string>(),
  reset: vi.fn(async () => true),
  setting: { signup: true, forgot: true },
}));

// The real actions and settings of Better Auth, with a database and a browser in memory.
vi.mock("better-auth/adapters/prisma", async () => {
  const { memoryAdapter } = await import("better-auth/adapters/memory");
  return { prismaAdapter: () => memoryAdapter(db as never) };
});
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ cookie: [...jar].map(([name, value]) => `${name}=${encodeURIComponent(value)}`).join("; ") }),
  cookies: async () => ({ set: (name: string, value: string) => jar.set(name, value) }),
}));
// Better Auth loads next/headers by itself, out of reach of the mock above. This does what its plugin does.
vi.mock("better-auth/next-js", async () => {
  const { createAuthMiddleware } = await import("better-auth/api");
  const handler = createAuthMiddleware(async (ctx) => {
    for (const cookie of ctx.context.responseHeaders?.getSetCookie() ?? []) {
      const [, name, value] = /^([^=]+)=([^;]*)/.exec(cookie)!;
      if (/max-age=0/i.test(cookie)) jar.delete(name);
      else jar.set(name, decodeURIComponent(value));
    }
  });
  return { nextCookies: () => ({ id: "test-cookies", hooks: { after: [{ matcher: () => true, handler }] } }) };
});
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`REDIRECT ${path}`);
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/prisma", () => ({ prisma: { verification: { deleteMany: vi.fn() } } }));
const { notify, join } = vi.hoisted(() => ({ notify: vi.fn(), join: vi.fn(async () => {}) }));
vi.mock("@/lib/server/services/notification.service", () => ({ notify, PASSWORD_CHANGED: "changed" }));
vi.mock("@/lib/server/services/error.service", () => ({ recordError: vi.fn() }));
vi.mock("@/lib/server/rate-limit", () => ({ checkAuthRateLimit: async () => ({}) }));
vi.mock("@/lib/server/services/tenancy.service", () => ({
  isSignupAllowed: async (email: string) => setting.signup || email === "invited@example.com",
  joinOnlyTenant: join,
}));
vi.mock("@/lib/server/site-config", () => ({
  isForgotPasswordEnabled: async () => setting.forgot,
}));
vi.mock("@/lib/server/email", () => ({
  isEmailReady: true,
  sendInBackground: (sending: Promise<unknown>) => void sending,
  sendVerificationEmailLink: vi.fn(async () => true),
  sendPasswordResetEmail: reset,
}));

import { changePassword, login, requestPasswordReset, signOut, signup } from "@/lib/server/auth-actions";

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
};
/** Where the action sends the person, or what it answers. */
const run = (action: Promise<unknown>) => action.catch((error: Error) => error.message);
const ana = { email: "ana@example.com", password: "first-password" };

beforeEach(async () => {
  for (const table of Object.values(db)) table.length = 0;
  jar.clear();
  reset.mockClear();
  notify.mockClear();
  setting.signup = setting.forgot = true;
  expect(await run(signup(form(ana)))).toBe("REDIRECT /verify-email");
  db.user[0].emailVerified = true;
  jar.clear();
});

describe("signing in", () => {
  it("goes to the page that asked, and only with the right password", async () => {
    expect(await run(login(form({ ...ana, password: "wrong" })))).toEqual({ error: "Invalid email or password" });
    expect(await run(login(form({ ...ana, email: "nobody@example.com" })))).toEqual({ error: "Invalid email or password" });
    expect(jar.size).toBe(0);
    expect(await run(login(form({ ...ana, callbackUrl: "/dashboard/settings" })))).toBe("REDIRECT /dashboard/settings");
    jar.clear();
    expect(await run(login(form({ ...ana, callbackUrl: "https://evil.example" })))).toBe("REDIRECT /dashboard");
  });

  it("sends someone without a verified address to the page that explains it", async () => {
    db.user[0].emailVerified = false;
    expect(await run(login(form(ana)))).toBe("REDIRECT /verify-email");
  });

  it("ends the session on the server when signing out", async () => {
    await run(login(form(ana)));
    const before = db.session.length;
    expect(await run(signOut())).toBe("REDIRECT /login");
    expect(db.session).toHaveLength(before - 1);
  });
});

describe("signing up", () => {
  it("names the field when the address is taken, and stops when sign-up is closed", async () => {
    expect(await run(signup(form(ana)))).toMatchObject({ fieldErrors: { email: expect.any(String) } });
    setting.signup = false;
    expect(await run(signup(form({ ...ana, email: "new@example.com" })))).toMatchObject({ fieldErrors: { email: expect.stringContaining("closed") } });
    expect(db.user).toHaveLength(1);
    // Someone who is invited can still come in.
    expect(await run(signup(form({ ...ana, email: "invited@example.com" })))).toBe("REDIRECT /verify-email");
  });

  it("never lets someone make themselves super admin", async () => {
    await run(signup(form({ email: "eve@example.com", password: "some-password", superAdmin: "true" })));
    expect(db.user.find((user) => user.email === "eve@example.com")?.superAdmin).toBe(false);
  });

  it("offers every new account to the only tenant, and still works when that fails", async () => {
    join.mockClear();
    join.mockRejectedValueOnce(new Error("down"));
    expect(await run(signup(form({ email: "bo@example.com", password: "some-password" })))).toBe("REDIRECT /verify-email");
    expect(join).toHaveBeenCalledWith(expect.objectContaining({ email: "bo@example.com" }));
  });
});

describe("passwords", () => {
  it("needs the current one, and ends every other session", async () => {
    await run(login(form(ana)));
    jar.clear();
    await run(login(form(ana)));
    const next = { newPassword: "second-password", confirmPassword: "second-password" };
    expect(await run(changePassword(form({ currentPassword: "wrong", ...next })))).toMatchObject({
      fieldErrors: { currentPassword: expect.any(String) },
    });
    expect(notify).not.toHaveBeenCalled();
    expect(await run(changePassword(form({ currentPassword: ana.password, ...next })))).toEqual({ success: true });
    expect(notify).toHaveBeenCalledWith([db.user[0].id], "changed");
    expect(db.session).toHaveLength(1);
    jar.clear();
    expect(await run(login(form(ana)))).toEqual({ error: "Invalid email or password" });
  });

  it("answers the same for a known and an unknown address", async () => {
    const ask = (email: string) => run(requestPasswordReset(form({ email })));
    expect(await ask(ana.email)).toEqual(await ask("nobody@example.com"));
    expect(reset).toHaveBeenCalledTimes(1);
    setting.forgot = false;
    expect(await ask(ana.email)).toEqual({ success: true });
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
