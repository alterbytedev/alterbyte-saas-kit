import "server-only";

import { createHash } from "node:crypto";
import { createRemoteJWKSet, jwtVerify, type JWTPayload, type JWTVerifyGetKey, type KeyObject } from "jose";
import { env } from "@/config/env";
import { sso } from "@/config/sso";

/** Only pairs of a private and a public key. With a shared secret, whoever can check could also sign. */
const ALGORITHMS = ["RS256", "RS384", "RS512", "PS256", "ES256", "ES384", "EdDSA"];
const LOGOUT_EVENT = "http://schemas.openid.net/event/backchannel-logout";
/** Clocks of two servers are never exactly the same. */
const CLOCK_SECONDS = 30;
/** A token goes straight from one website to the other. A longer life only helps a thief. */
const LONGEST_SECONDS = 5 * 60;

/** Who a token is for: this website and nobody else. */
const audience = sso?.way === "oidc" ? sso.clientId : new URL(env.APP_URL).origin;

let keys: Promise<JWTVerifyGetKey | KeyObject> | undefined;

async function findKeys(): Promise<JWTVerifyGetKey | KeyObject> {
  if (sso?.way === "token") return sso.key instanceof URL ? createRemoteJWKSet(sso.key) : sso.key;
  const answer = await fetch(`${sso?.issuer}/.well-known/openid-configuration`, { signal: AbortSignal.timeout(10_000) });
  const { jwks_uri: address, issuer } = (await answer.json()) as { jwks_uri: string; issuer: string };
  if (issuer.replace(/\/$/, "") !== sso?.issuer) throw new Error("The other website gives another issuer than SSO_ISSUER");
  return createRemoteJWKSet(new URL(address));
}

async function verify(token: string): Promise<JWTPayload> {
  keys ??= findKeys();
  // A failure is not remembered: the other website may be back in a minute.
  const key = await keys.catch((error: unknown) => {
    keys = undefined;
    throw error;
  });
  const options = { algorithms: ALGORITHMS, audience, clockTolerance: CLOCK_SECONDS, ...(sso?.way === "oidc" && { issuer: [sso.issuer, `${sso.issuer}/`] }) };
  const { payload } = typeof key === "function" ? await jwtVerify(token, key, options) : await jwtVerify(token, key, options);
  return payload;
}

/** What the other website says about a person. */
export interface SsoClaims {
  sub: string;
  email: string;
  emailVerified: boolean;
  name?: string;
}

/**
 * Checks a token of `SSO_LOGIN_URL`. `verifier` was made in this browser when the
 * sign-in started, and its hash has to be in the token. So a token that is
 * stolen or sent to someone else opens nothing.
 */
export async function readSignInToken(token: string, verifier: string | undefined): Promise<SsoClaims> {
  const { sub, email, email_verified, name, nonce, exp, iat, events } = await verify(token);
  if (events) throw new Error("This token is for signing out");
  if (!exp || !iat || exp - iat > LONGEST_SECONDS) throw new Error("The token needs iat and exp, at most 5 minutes apart");
  if (!verifier || nonce !== createHash("sha256").update(verifier).digest("base64url")) {
    throw new Error("nonce is not the code_challenge of this sign-in");
  }
  if (!sub || typeof email !== "string") throw new Error("The token needs sub and email");
  return { sub, email, emailVerified: email_verified === true, name: typeof name === "string" ? name : undefined };
}

/** Checks the message that someone signed out there (OpenID Connect Back-Channel Logout). */
export async function readLogoutToken(token: string): Promise<{ sub?: string; sid?: string }> {
  const { sub, sid, events, nonce, iat } = await verify(token);
  if (typeof events !== "object" || events === null || !(LOGOUT_EVENT in events)) throw new Error("This token is not for signing out");
  // A token for signing in must never do here.
  if (nonce !== undefined) throw new Error("A token for signing out has no nonce");
  if (!iat || Date.now() / 1000 - iat > LONGEST_SECONDS) throw new Error("This token is too old");
  if (!sub && typeof sid !== "string") throw new Error("The token needs sub or sid");
  return { sub, sid: typeof sid === "string" ? sid : undefined };
}
