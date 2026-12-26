import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { impersonation } from "@/lib/server/impersonation";

const BASE = "http://localhost:3000";
const PASSWORD = "a-long-password";

const makeAuth = () => {
  const db: Record<string, Record<string, unknown>[]> = { user: [], session: [], account: [], verification: [] };
  const auth = betterAuth({
    baseURL: BASE,
    secret: "only-for-this-test-and-long-enough-32",
    database: memoryAdapter(db),
    emailAndPassword: { enabled: true },
    rateLimit: { enabled: false },
    user: { additionalFields: { superAdmin: { type: "boolean", defaultValue: false, input: false } } },
    plugins: [impersonation()],
  });
  return { auth, db };
};

let app: ReturnType<typeof makeAuth>;
/** The cookies of one browser, by name. */
let jar: Map<string, string>;

async function call(path: string, body?: object) {
  const response = await app.auth.handler(
    new Request(`${BASE}/api/auth${path}`, {
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json", Origin: BASE, Cookie: [...jar].map(([name, value]) => `${name}=${value}`).join("; ") },
      body: body && JSON.stringify(body),
    })
  );
  for (const line of response.headers.getSetCookie()) {
    const [, name, value] = /^([^=]+)=([^;]*)/.exec(line)!;
    if (value === "" || /max-age=0/i.test(line)) jar.delete(name);
    else jar.set(name, value);
  }
  return response;
}
const signIn = (email: string) => call("/sign-in/email", { email, password: PASSWORD });
const whoAmI = async () => ((await (await call("/get-session")).json()) as { user: { email: string } } | null)?.user.email;
const idOf = (email: string) => app.db.user.find((user) => user.email === email)!.id as string;

beforeEach(async () => {
  app = makeAuth();
  for (const email of ["boss@example.com", "ana@example.com"]) {
    jar = new Map();
    await call("/sign-up/email", { name: "Someone", email, password: PASSWORD });
  }
  app.db.user.find((user) => user.email === "boss@example.com")!.superAdmin = true;
  jar = new Map();
});

describe("looking as someone else", () => {
  it("goes there and back", async () => {
    await signIn("boss@example.com");
    expect((await call("/impersonation/start", { userId: idOf("ana@example.com") })).status).toBe(200);
    expect(await whoAmI()).toBe("ana@example.com");
    expect(await (await call("/impersonation/status")).json()).toEqual({ active: true });
    expect((await call("/impersonation/stop", {})).status).toBe(200);
    expect(await whoAmI()).toBe("boss@example.com");
  });

  it("is only for super admins, and never as another one", async () => {
    await signIn("ana@example.com");
    expect((await call("/impersonation/start", { userId: idOf("boss@example.com") })).status).toBe(403);
    jar = new Map();
    await signIn("boss@example.com");
    app.db.user.find((user) => user.email === "ana@example.com")!.superAdmin = true;
    expect((await call("/impersonation/start", { userId: idOf("ana@example.com") })).status).toBe(403);
  });

  it("leaves nothing for the next person on this browser", async () => {
    await signIn("boss@example.com");
    await call("/impersonation/start", { userId: idOf("ana@example.com") });
    const kept = jar.get([...jar.keys()].find((name) => name.includes("impersonator"))!)!;
    await call("/sign-out", {});
    expect([...jar.keys()].filter((name) => name.includes("impersonator"))).toEqual([]);

    // Also when the cookie was kept: it belongs to another session.
    await signIn("ana@example.com");
    jar.set("impersonator", kept);
    expect(await (await call("/impersonation/status")).json()).toEqual({ active: false });
    jar.set("impersonator", kept);
    expect((await call("/impersonation/stop", {})).status).toBe(400);
    expect(await whoAmI()).toBe("ana@example.com");
  });
});
