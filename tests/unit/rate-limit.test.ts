import { beforeEach, describe, expect, it, vi } from "vitest";

/** Stands in for the table: the key is the first value in the query. */
const { counts, prisma, ownAddresses } = vi.hoisted(() => {
  const ownAddresses = new Set<string>();
  const counts = new Map<string, number>();
  return {
    counts,
    ownAddresses,
    prisma: {
      session: {
        findFirst: async ({ where }: { where: { ipAddress: string } }) => (ownAddresses.has(where.ipAddress) ? { id: "s" } : null),
      },
      $queryRaw: async (_sql: unknown, key: string) => {
        counts.set(key, (counts.get(key) ?? 0) + 1);
        return [{ count: counts.get(key) }];
      },
      $executeRaw: async () => 0,
    },
  };
});

vi.mock("@/lib/server/prisma", () => ({ prisma }));

import {
  RATE_LIMITS,
  checkApiRateLimit,
  checkAuthRateLimit,
  getClientIdentifier,
} from "@/lib/server/rate-limit";

const from = (address: string) => new Headers({ "x-forwarded-for": address });

async function signIn(address: string, email: string, times: number) {
  let last: { error?: string } = {};
  for (let i = 0; i < times; i += 1) {
    last = await checkAuthRateLimit("/sign-in/email", from(address), email);
  }
  return last;
}

beforeEach(() => {
  counts.clear();
  ownAddresses.clear();
});

describe("getClientIdentifier", () => {
  it("takes the first forwarded address, then x-real-ip, then unknown", () => {
    expect(getClientIdentifier(from("203.0.113.1, 10.0.0.1"))).toBe("203.0.113.1");
    expect(getClientIdentifier(new Headers({ "x-real-ip": "198.51.100.2" }))).toBe("198.51.100.2");
    expect(getClientIdentifier(undefined)).toBe("unknown");
  });

  it("counts all addresses of one IPv6 line as one", () => {
    expect(getClientIdentifier(from("2001:db8:1:2:aaaa::1"))).toBe(getClientIdentifier(from("2001:db8:1:2::9")));
    expect(getClientIdentifier(from("2001:db8:1:3::9"))).not.toBe(getClientIdentifier(from("2001:db8:1:2::9")));
  });
});

describe("checkAuthRateLimit", () => {
  const { max } = RATE_LIMITS.login;

  it("stops guessing one account, however the email is written", async () => {
    expect((await signIn("1.1.1.1", "a@example.com", max)).error).toBeUndefined();
    expect((await signIn("1.1.1.1", " A@Example.com", 1)).error).toContain("Too many attempts");
  });

  it("does not stop a colleague or another address", async () => {
    await signIn("1.1.1.1", "a@example.com", max + 1);
    expect((await signIn("1.1.1.1", "b@example.com", 1)).error).toBeUndefined();
    expect((await signIn("2.2.2.2", "a@example.com", 1)).error).toBeUndefined();
  });

  it("stops one address that tries many accounts", async () => {
    for (let i = 0; i < RATE_LIMITS["login-address"].max; i += 1) {
      await signIn("1.1.1.1", `user${i}@example.com`, 1);
    }
    expect((await signIn("1.1.1.1", "new@example.com", 1)).error).toBeDefined();
  });

  it("stops guessing one account from many addresses, but not its owner", async () => {
    for (let i = 0; i < RATE_LIMITS["login-account"].max; i += 1) await signIn(`10.0.0.${i}`, "a@example.com", 1);
    expect((await signIn("9.9.9.9", "a@example.com", 1)).error).toContain("60 minutes");
    ownAddresses.add("9.9.9.9");
    expect((await signIn("9.9.9.9", "a@example.com", 1)).error).toBeUndefined();
  });

  it("stops guessing the current password in one session", async () => {
    const guess = (session: string) =>
      checkAuthRateLimit("/change-password", new Headers({ cookie: `better-auth.session_token=${session}` }), undefined);
    for (let i = 0; i < RATE_LIMITS["own-password"].max; i += 1) expect((await guess("a.b")).error).toBeUndefined();
    expect((await guess("a.b")).error).toContain("Too many attempts");
    expect((await guess("c.d")).error).toBeUndefined();
  });

  it("leaves other paths alone and stores no address or email", async () => {
    await checkAuthRateLimit("/get-session", from("1.1.1.1"), undefined);
    expect(counts.size).toBe(0);
    await signIn("1.1.1.1", "a@example.com", 1);
    expect([...counts.keys()].join()).not.toMatch(/1\.1\.1\.1|example/);
  });
});

describe("checkApiRateLimit", () => {
  it("stops after the maximum", async () => {
    const request = new Request("http://localhost/api", { headers: from("1.1.1.1") });
    for (let i = 0; i < RATE_LIMITS.api.max; i += 1) {
      expect((await checkApiRateLimit(request)).error).toBeUndefined();
    }
    expect((await checkApiRateLimit(request)).error).toContain("Too many requests");
  });
});
