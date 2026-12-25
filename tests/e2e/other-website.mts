/**
 * Stands in for the other website of docs/guide/single-sign-on.md: people are signed
 * in here first. Playwright starts it next to the app. It knows both ways, so
 * `SSO_WAY=oidc npx playwright test sso` checks the other one.
 */
import { createServer, type IncomingMessage } from "node:http";
import { exportJWK, generateKeyPair, SignJWT } from "jose";

const APP = "http://localhost:3000";
const OWN = "http://localhost:3999";
/** Fixed, and never taken from the address: else a token could be sent to a stranger. */
const CALLBACK = `${APP}/api/auth/callback/sso`;
const LOGOUT_EVENT = "http://schemas.openid.net/event/backchannel-logout";
const isOidc = process.env.SSO_WAY === "oidc";
const audience = isOidc ? "app" : APP;

const { privateKey, publicKey } = await generateKeyPair("RS256");
const jwks = { keys: [{ ...(await exportJWK(publicKey)), kid: "1", alg: "RS256", use: "sig" }] };
const sign = (claims: Record<string, unknown>) =>
  new SignJWT(claims).setProtectedHeader({ alg: "RS256", kid: "1" }).setIssuer(OWN).setAudience(audience).setIssuedAt().setExpirationTime("60s").sign(privateKey);

interface Person { sub: string; email: string; name: string; email_verified: boolean; sid: string }
const readPerson = (request: IncomingMessage): Person | null => {
  const cookie = /person=([^;]+)/.exec(request.headers.cookie ?? "")?.[1];
  return cookie ? (JSON.parse(decodeURIComponent(cookie)) as Person) : null;
};
/** For OpenID Connect: what belongs to a code that was given out. */
const codes = new Map<string, Record<string, unknown>>();

createServer(async (request, response) => {
  const url = new URL(request.url!, OWN);
  const go = (to: string | URL) => response.writeHead(302, { Location: String(to) }).end();
  const json = (body: object) => response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(body));
  const person = readPerson(request);

  if (url.pathname === "/jwks") return json(jwks);
  if (url.pathname === "/.well-known/openid-configuration") {
    return json({ issuer: OWN, authorization_endpoint: `${OWN}/sso`, token_endpoint: `${OWN}/token`, jwks_uri: `${OWN}/jwks`, id_token_signing_alg_values_supported: ["RS256"] });
  }
  if (url.pathname === "/sign-in") {
    const given = Object.fromEntries(url.searchParams);
    const signedIn: Person = { sub: given.email, email: given.email, name: "Ana Other", email_verified: given.unverified === undefined, sid: `browser-${Date.now()}` };
    response.setHeader("Set-Cookie", `person=${encodeURIComponent(JSON.stringify(signedIn))}; Path=/`);
    return go("/");
  }
  if (url.pathname === "/sso") {
    if (!person) return go("/");
    const back = new URL(CALLBACK);
    back.searchParams.set("state", url.searchParams.get("state")!);
    if (isOidc) {
      const code = crypto.randomUUID();
      codes.set(code, { ...person, nonce: url.searchParams.get("nonce") });
      back.searchParams.set("code", code);
    } else back.searchParams.set("code", await sign({ ...person, nonce: url.searchParams.get("code_challenge") }));
    return go(back);
  }
  if (url.pathname === "/token") {
    let body = "";
    for await (const part of request) body += part;
    const claims = codes.get(new URLSearchParams(body).get("code") ?? "");
    return claims ? json({ token_type: "Bearer", access_token: "unused", id_token: await sign(claims) }) : response.writeHead(400).end();
  }
  if (url.pathname === "/sign-out") {
    if (person) {
      const { sub, sid } = person;
      const body = new URLSearchParams({ logout_token: await sign({ sub, sid, events: { [LOGOUT_EVENT]: {} } }) });
      await fetch(`${APP}/api/sso/logout`, { method: "POST", body });
    }
    response.setHeader("Set-Cookie", "person=; Path=/; Max-Age=0");
    return go("/");
  }
  response.writeHead(200, { "Content-Type": "text/html" }).end(
    `<h1>Other website</h1><p>${person ? `Signed in as ${person.email}` : "Signed out"}</p>
     <a href="${APP}/sso?to=/dashboard/settings">Open the app</a> <a href="/sign-out">Sign out</a>`
  );
}).listen(3999);
