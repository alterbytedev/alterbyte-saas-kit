// @vitest-environment node
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = Record<string, unknown>;
const { db, email, actor, canManage, prisma, allowed } = vi.hoisted(() => ({
  db: { user: [], session: [], account: [], verification: [] } as Record<string, Row[]>,
  email: { isEmailReady: true, verify: vi.fn(), reset: vi.fn(), welcome: vi.fn() },
  actor: { id: "manager", role: "manager", email: "m@example.com" },
  canManage: vi.fn(),
  allowed: { reset: true, rate: true },
  prisma: { user: { findUnique: vi.fn(), create: vi.fn() }, verification: { deleteMany: vi.fn() } },
}));

// The real settings of src/lib/server/better-auth.ts, on a database in memory.
vi.mock("better-auth/adapters/prisma", async () => {
  const { memoryAdapter } = await import("better-auth/adapters/memory");
  return { prismaAdapter: () => memoryAdapter(db as never) };
});
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/server/prisma", () => ({ prisma }));
vi.mock("@/lib/server/email", () => ({
  get isEmailReady() {
    return email.isEmailReady;
  },
  sendInBackground: (sending: Promise<unknown>) => void sending,
  sendVerificationEmailLink: email.verify,
  sendPasswordResetEmail: email.reset,
  sendWelcomeEmail: email.welcome,
}));
vi.mock("@/lib/server/rate-limit", () => ({
  checkAuthRateLimit: async () => ({}),
  checkRateLimit: async () => ({ allowed: allowed.rate }),
}));
const { notify } = vi.hoisted(() => ({ notify: vi.fn() }));
vi.mock("@/lib/server/services/notification.service", () => ({ notify, PASSWORD_CHANGED: "changed" }));
vi.mock("@/lib/server/site-config", () => ({
  isSignupEnabled: async () => true,
  isForgotPasswordEnabled: async () => allowed.reset,
}));
vi.mock("@/lib/server/action-helpers", () => ({
  withActionPermission: (_permissions: string[], run: (user: typeof actor) => unknown) => run(actor),
}));
vi.mock("@/lib/server/services/access.service", async (original) => ({
  ...(await original<object>()),
  assertCanManageUser: canManage,
  assertCanGive: async () => {},
  changeAccess: (change: (tx: unknown) => unknown) => change(prisma),
}));

import { AccessError } from "@/lib/server/services/access.service";
import { addUser, sendPasswordReset } from "@/lib/server/admin-actions";
import { auth } from "@/lib/server/better-auth";

const person = { id: "", email: "ana@example.com" };
const signIn = (password: string) =>
  auth.api.signInEmail({ body: { email: person.email, password } }).then(
    () => true,
    () => false
  );

beforeEach(async () => {
  for (const table of Object.values(db)) table.length = 0;
  vi.clearAllMocks();
  email.isEmailReady = allowed.reset = allowed.rate = true;
  email.verify.mockResolvedValue(true);
  email.reset.mockResolvedValue(true);
  email.welcome.mockResolvedValue(true);
  canManage.mockResolvedValue(undefined);
  await auth.api.signUpEmail({ body: { name: "Ana", email: person.email, password: "first-password" } });
  person.id = String(db.user[0].id);
  prisma.user.findUnique.mockResolvedValue({ ...person });
});

describe("verification email", () => {
  it("goes out once at sign-up, and its link verifies the address", async () => {
    expect(email.verify).toHaveBeenCalledTimes(1);
    const [to, link] = email.verify.mock.calls[0];
    expect(to).toBe(person.email);
    expect(db.user[0].emailVerified).toBe(false);
    await auth.handler(new Request(link));
    expect(db.user[0].emailVerified).toBe(true);
  });
});

describe("reset link from an admin", () => {
  it("lets the person choose a password, and ends their sessions", async () => {
    expect(await sendPasswordReset(person.id)).toEqual({ success: true });
    // Nothing changes before the link is used.
    expect(await signIn("first-password")).toBe(true);

    const [to, link] = email.reset.mock.calls[0];
    expect(to).toBe(person.email);
    const page = new URL((await auth.handler(new Request(link))).headers.get("location")!);
    expect(page.pathname).toBe("/reset-password");
    db.user[0].emailVerified = true;
    await auth.api.resetPassword({ body: { token: page.searchParams.get("token")!, newPassword: "second-password" } });
    expect(notify).toHaveBeenCalledWith([person.id], "changed");

    expect(db.session).toHaveLength(0);
    expect(await signIn("first-password")).toBe(false);
    expect(await signIn("second-password")).toBe(true);
  });

  it("also works when people cannot ask for one themselves", async () => {
    allowed.reset = false;
    await sendPasswordReset(person.id);
    expect(email.reset).toHaveBeenCalledTimes(1);
  });

  it("is refused for someone with more access, and never sent", async () => {
    canManage.mockRejectedValue(new AccessError("You cannot change someone who has more access than you."));
    expect(await sendPasswordReset(person.id)).toEqual({ error: expect.stringContaining("more access") });
    expect(email.reset).not.toHaveBeenCalled();
    expect(db.verification).toHaveLength(0);
  });

  it("says so when the email cannot go out", async () => {
    email.reset.mockResolvedValue(false);
    expect(await sendPasswordReset(person.id)).toEqual({ error: expect.stringContaining("could not be sent") });
    allowed.rate = false;
    expect(await sendPasswordReset(person.id)).toEqual({ error: expect.stringContaining("Too many") });
    email.isEmailReady = false;
    expect(await sendPasswordReset(person.id)).toEqual({ error: expect.stringContaining("cannot send email") });
  });
});

describe("account made by an admin", () => {
  const form = () => {
    const data = new FormData();
    data.set("email", "new@example.com");
    data.set("role", "standard");
    return data;
  };

  beforeEach(() => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockImplementation(async ({ data }: { data: Row }) => {
      db.user.push({ ...data, createdAt: new Date(), updatedAt: new Date() });
      return data;
    });
  });

  it("has no password until the person chooses one, which also verifies the address", async () => {
    expect(await addUser(form())).toMatchObject({ success: true });
    const user = db.user.find((row) => row.email === "new@example.com")!;
    expect(db.account.filter((row) => row.userId === user.id)).toHaveLength(0);

    const [to, link] = email.welcome.mock.calls[0];
    expect(to).toBe("new@example.com");
    const page = new URL((await auth.handler(new Request(link))).headers.get("location")!);
    await auth.api.resetPassword({ body: { token: page.searchParams.get("token")!, newPassword: "my-own-password" } });
    expect(db.user.find((row) => row.id === user.id)!.emailVerified).toBe(true);
    const signedIn = await auth.api.signInEmail({ body: { email: "new@example.com", password: "my-own-password" } });
    expect(signedIn.user.id).toBe(user.id);
    // The first password is no news. A later one is.
    expect(notify).not.toHaveBeenCalled();
  });

  it("is not made when the site cannot send email", async () => {
    email.isEmailReady = false;
    expect(await addUser(form())).toEqual({ error: expect.stringContaining("cannot send email") });
    expect(prisma.user.create).not.toHaveBeenCalled();
  });
});

describe("BETTER_AUTH_SECRET", () => {
  async function load(secret: string) {
    vi.stubEnv("DATABASE_URL", "postgresql://user:pass@localhost:5432/db");
    vi.stubEnv("BETTER_AUTH_SECRET", secret);
    vi.resetModules();
    return import("@/config/env").finally(() => vi.unstubAllEnvs());
  }

  it("is refused when it is still the text of .env.example", async () => {
    const example = /^BETTER_AUTH_SECRET="(.+)"/m.exec(readFileSync(".env.example", "utf8"))![1];
    await expect(load(example)).rejects.toThrow("still the example");
    await expect(load("a-real-secret-that-is-long-enough-1234")).resolves.toBeDefined();
  });
});
