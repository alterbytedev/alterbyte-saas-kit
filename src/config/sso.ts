import "server-only";

import { createPublicKey, type KeyObject } from "node:crypto";
import { env } from "./env";

/** The other website, when it can be a provider of sign-ins (OpenID Connect). */
interface OidcSso {
  way: "oidc";
  name: string;
  issuer: string;
  clientId: string;
  clientSecret: string;
}

/** The other website, when it signs a short token itself. */
interface TokenSso {
  way: "token";
  name: string;
  loginUrl: string;
  /** Checks what the other website signed. Nobody can sign with it. */
  key: KeyObject | URL;
}

type Settings = Pick<typeof env, "SSO_NAME" | "SSO_ISSUER" | "SSO_CLIENT_ID" | "SSO_CLIENT_SECRET" | "SSO_LOGIN_URL" | "SSO_PUBLIC_KEY" | "SSO_JWKS_URL">;

function readUrl(name: string, value: string): URL {
  const url = URL.canParse(value) ? new URL(value) : undefined;
  // Without https, someone on the same network can change what is on its way.
  if (!url || (url.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(url.hostname))) {
    throw new Error(`${name} has to be an https address`);
  }
  return url;
}

function readKey(text: string): KeyObject {
  // Many hosts keep a setting on one line.
  const pem = text.replaceAll("\\n", "\n");
  if (pem.includes("PRIVATE KEY")) throw new Error("SSO_PUBLIC_KEY holds the private key. That one stays in the other website");
  try {
    return createPublicKey(pem);
  } catch {
    throw new Error("SSO_PUBLIC_KEY is not a public key. It starts with -----BEGIN PUBLIC KEY-----");
  }
}

/** Half a set-up is an error at the start, not a button that does not work. */
export function readSso(settings: Settings): OidcSso | TokenSso | null {
  const { SSO_NAME: name, SSO_ISSUER: issuer, SSO_CLIENT_ID: clientId, SSO_CLIENT_SECRET: clientSecret, SSO_LOGIN_URL: loginUrl, SSO_PUBLIC_KEY: key, SSO_JWKS_URL: jwks } = settings;
  if (issuer && loginUrl) throw new Error("Set SSO_ISSUER or SSO_LOGIN_URL, not both. See docs/guide/single-sign-on.md");
  if (issuer) {
    if (!name || !clientId || !clientSecret) throw new Error("SSO_ISSUER also needs SSO_NAME, SSO_CLIENT_ID and SSO_CLIENT_SECRET");
    readUrl("SSO_ISSUER", issuer);
    return { way: "oidc", name, issuer: issuer.replace(/\/$/, ""), clientId, clientSecret };
  }
  if (loginUrl) {
    if (!name || !(key || jwks)) throw new Error("SSO_LOGIN_URL also needs SSO_NAME, and SSO_PUBLIC_KEY or SSO_JWKS_URL");
    return { way: "token", name, loginUrl: readUrl("SSO_LOGIN_URL", loginUrl).href, key: key ? readKey(key) : readUrl("SSO_JWKS_URL", jwks!) };
  }
  return null;
}

/** Null while there is no other website. */
export const sso = readSso(env);
