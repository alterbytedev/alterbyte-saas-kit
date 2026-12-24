import { createHash } from "node:crypto";
import { exportSPKI, generateKeyPair, SignJWT, type CryptoKey } from "jose";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const { key, signUpAllowed, db } = vi.hoisted(() => ({
  key: { pem: "" },
  signUpAllowed: vi.fn(),
  db: { user: { findUnique: vi.fn() }, session: { deleteMany: vi.fn() }, account: { findFirst: vi.fn() } },
}));
vi.mock("@/config/sso", async (original) => {
  const { readSso } = await original<typeof import("@/config/sso")>();
  const { createPublicKey } = await import("node:crypto");
  // The key is made below, after this file was loaded.
  return { readSso, sso: { way: "token", name: "Other", loginUrl: "https://other.com/sso", get key() { return createPublicKey(key.pem); } } };
});
vi.mock("@/lib/server/prisma", () => ({ prisma: db }));
vi.mock("@/lib/server/services/tenancy.service", () => ({ isSignupAllowed: signUpAllowed }));

import { readSso } from "@/config/sso";
import { endSsoSessions, getRefusal, getSsoSession } from "@/lib/server/services/sso.service";
import { readLogoutToken, readSignInToken } from "@/lib/server/sso-tokens";

const HERE = "http://localhost:3000";
const EVENTS = { "http://schemas.openid.net/event/backchannel-logout": {} };
const verifier = "secret-of-this-browser";
const nonce = createHash("sha256").update(verifier).digest("base64url");
const person = { sub: "7", email: "ana@example.com", email_verified: true, name: "Ana", nonce };
let own: CryptoKey;
let stranger: CryptoKey;

const sign = (claims: Record<string, unknown>, { audience = HERE, seconds = 60, by = own, issued = Math.floor(Date.now() / 1000) } = {}) =>
  new SignJWT(claims).setProtectedHeader({ alg: "ES256" }).setAudience(audience).setIssuedAt(issued).setExpirationTime(issued + seconds).sign(by);

beforeAll(async () => {
  const pair = await generateKeyPair("ES256", { extractable: true });
  own = pair.privateKey;
  key.pem = await exportSPKI(pair.publicKey);
  stranger = (await generateKeyPair("ES256")).privateKey;
});
beforeEach(() => vi.resetAllMocks());

describe("a token for signing in", () => {
  it("is taken when the other website made it for this sign-in", async () => {
    expect(await readSignInToken(await sign(person), verifier)).toEqual({ sub: "7", email: "ana@example.com", emailVerified: true, name: "Ana" });
  });

  it.each([
    ["signed by someone else", () => sign(person, { by: stranger })],
    ["for another website", () => sign(person, { audience: "https://another.com" })],
    ["that is old", () => sign(person, { issued: Math.floor(Date.now() / 1000) - 300 })],
    ["that lives for a day", () => sign(person, { seconds: 86_400 })],
    ["from another sign-in", () => sign({ ...person, nonce: "x" })],
    ["without nonce", () => sign({ ...person, nonce: undefined })],
    ["for signing out", () => sign({ ...person, events: EVENTS })],
    ["without a person", () => sign({ ...person, sub: undefined })],
    ["without signature", async () => `${Buffer.from('{"alg":"none"}').toString("base64url")}.${(await sign(person)).split(".")[1]}.`],
    // The public key is public: it must not work as a shared secret.
    ["signed with the public key", () => new SignJWT(person).setProtectedHeader({ alg: "HS256" }).setAudience(HERE).setIssuedAt().setExpirationTime("60s").sign(new TextEncoder().encode(key.pem))],
  ])("%s is refused", async (_name, make) => {
    await expect(readSignInToken(await make(), verifier)).rejects.toThrow();
  });

  it("is refused in a browser that did not start it", async () => {
    await expect(readSignInToken(await sign(person), "another-secret")).rejects.toThrow("nonce");
    await expect(readSignInToken(await sign(person), undefined)).rejects.toThrow("nonce");
  });

  it("does not say that an address is confirmed when the other website does not", async () => {
    expect(await readSignInToken(await sign({ ...person, email_verified: "yes" }), verifier)).toMatchObject({ emailVerified: false });
  });
});

describe("a token for signing out", () => {
  it("names the person or the browser", async () => {
    expect(await readLogoutToken(await sign({ sub: "7", sid: "b", events: EVENTS }))).toEqual({ sub: "7", sid: "b" });
    for (const claims of [{ events: EVENTS }, { sub: "7" }, { sub: "7", events: "x" }, { ...person, events: EVENTS }]) {
      await expect(readLogoutToken(await sign(claims)), JSON.stringify(claims)).rejects.toThrow();
    }
    await expect(readLogoutToken(await sign({ sub: "7", events: EVENTS }, { by: stranger }))).rejects.toThrow();
  });

  it("only ends sessions that came through there, and never everyone's", async () => {
    db.session.deleteMany.mockResolvedValue({ count: 1 });
    await endSsoSessions({ sub: "7" });
    const user = { accounts: { some: { providerId: "sso", accountId: "7" } } };
    expect(db.session.deleteMany).toHaveBeenLastCalledWith({ where: { ssoSession: { not: null }, user } });
    await endSsoSessions({ sub: "7", sid: "b" });
    expect(db.session.deleteMany).toHaveBeenLastCalledWith({ where: { ssoSession: "b", user } });
    db.session.deleteMany.mockClear();
    expect(await endSsoSessions({})).toBe(0);
    expect(db.session.deleteMany).not.toHaveBeenCalled();
  });

  it("remembers the browser there, or else the person", async () => {
    db.account.findFirst.mockResolvedValueOnce({ accountId: "7", idToken: await sign({ ...person, sid: "b" }) });
    expect(await getSsoSession("u")).toBe("b");
    db.account.findFirst.mockResolvedValueOnce({ accountId: "7", idToken: await sign(person) });
    expect(await getSsoSession("u")).toBe("7");
  });
});

describe("who may come in", () => {
  const ana = { id: "u", email: "ana@example.com", emailVerified: true };
  it("follows the rules of signing up, and never lets a super admin in", async () => {
    signUpAllowed.mockResolvedValue(false);
    expect(await getRefusal(ana, true)).toBe("sso_closed");
    signUpAllowed.mockResolvedValue(true);
    expect(await getRefusal(ana, true)).toBeNull();
    expect(await getRefusal({ ...ana, emailVerified: false }, true)).toBe("sso_email");
    db.user.findUnique.mockResolvedValue({ superAdmin: false });
    expect(await getRefusal(ana, false)).toBeNull();
    db.user.findUnique.mockResolvedValue({ superAdmin: true });
    expect(await getRefusal(ana, false)).toBe("sso_super_admin");
  });
});

describe("the settings", () => {
  const none = { SSO_NAME: undefined, SSO_ISSUER: undefined, SSO_CLIENT_ID: undefined, SSO_CLIENT_SECRET: undefined, SSO_LOGIN_URL: undefined, SSO_PUBLIC_KEY: undefined, SSO_JWKS_URL: undefined };
  const token = { ...none, SSO_NAME: "Other", SSO_LOGIN_URL: "https://other.com/sso" };

  it("are off, or one complete way", () => {
    expect(readSso(none)).toBeNull();
    expect(readSso({ ...none, SSO_NAME: "Keycloak", SSO_ISSUER: "https://id.com/realms/a/", SSO_CLIENT_ID: "a", SSO_CLIENT_SECRET: "b" })).toMatchObject({ way: "oidc", issuer: "https://id.com/realms/a" });
    // On one line, as many hosts keep it.
    expect(readSso({ ...token, SSO_PUBLIC_KEY: key.pem.replaceAll("\n", "\\n") })).toMatchObject({ way: "token" });
  });

  it.each([
    ["half of it", { ...none, SSO_ISSUER: "https://id.com" }, "also needs"],
    ["no key", token, "SSO_PUBLIC_KEY or SSO_JWKS_URL"],
    ["both ways", { ...token, SSO_ISSUER: "https://id.com" }, "not both"],
    ["no https", { ...token, SSO_LOGIN_URL: "http://other.com", SSO_JWKS_URL: "https://other.com/jwks" }, "https"],
    ["the private key", { ...token, SSO_PUBLIC_KEY: "-----BEGIN PRIVATE KEY-----" }, "private key"],
    ["no key at all", { ...token, SSO_PUBLIC_KEY: "abc" }, "not a public key"],
  ])("say what is wrong with %s", (_name, settings, message) => expect(() => readSso(settings)).toThrow(message));
});
