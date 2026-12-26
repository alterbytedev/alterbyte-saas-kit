import "server-only";

import { createHash } from "node:crypto";
import { getIP } from "better-auth/api";
import { getSessionCookie } from "better-auth/cookies";
import { env } from "@/config/env";
import { prisma } from "./prisma";

const MINUTE = 60;

/** `max` attempts per `seconds`, counted in the database so every server shares them. */
export const RATE_LIMITS = {
  /** One person guessing one account. */
  login: { max: 10, seconds: 15 * MINUTE },
  /** One address over all accounts. Higher, because an office shares one address. */
  "login-address": { max: 50, seconds: 15 * MINUTE },
  /** One account from all addresses together, for guessing that is spread out. */
  "login-account": { max: 100, seconds: 60 * MINUTE },
  /** Guessing the current password in a session that was left open or stolen. */
  "own-password": { max: 10, seconds: 15 * MINUTE },
  signup: { max: 5, seconds: 15 * MINUTE },
  "resend-email": { max: 3, seconds: 15 * MINUTE },
  "forgot-password": { max: 5, seconds: 15 * MINUTE },
  /** Reset links that one admin sends to others. */
  "admin-reset": { max: 20, seconds: 60 * MINUTE },
  "tenant-invite": { max: 20, seconds: 60 * MINUTE },
  "browser-error": { max: 20, seconds: MINUTE },
  /** Page speed reports. Apart from "api", so measuring never blocks the app of a busy office. */
  "web-vital": { max: 120, seconds: MINUTE },
  // samples:start
  /** Answers to the public survey from one address. */
  survey: { max: 5, seconds: 15 * MINUTE },
  // samples:end
  api: { max: 300, seconds: MINUTE },
} as const;

type RateLimitAction = keyof typeof RATE_LIMITS;

/**
 * The visitor's IP address, written as Better Auth saves it with a session. One
 * IPv6 line has countless addresses, so those count as one (the first 64 bits).
 * Vercel sets these headers itself, so a visitor cannot fake them.
 */
export function getClientIdentifier(headers: Headers | undefined): string {
  const forwarded = headers?.get("x-forwarded-for")?.split(",")[0]?.trim();
  const address = forwarded || headers?.get("x-real-ip");
  return address ? (getIP(new Headers({ "x-forwarded-for": address }), {}) ?? address) : "unknown";
}

/**
 * Counts one attempt and says whether it is allowed. One statement, so attempts
 * at the same moment are all counted.
 */
export async function checkRateLimit(
  action: RateLimitAction,
  identifier: string
): Promise<{ allowed: boolean }> {
  const { max, seconds } = RATE_LIMITS[action];
  // Hashed: no addresses or emails in this table.
  const key = `${action}:${createHash("sha256").update(identifier).digest("hex")}`;

  const [row] = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt")
    VALUES (${key}, 1, now() + ${seconds} * interval '1 second')
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."resetAt" <= now() THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" <= now() THEN EXCLUDED."resetAt" ELSE "RateLimit"."resetAt" END
    RETURNING "count"`;
  const count = row?.count ?? 1;

  // A new count is a good moment to clear out the old ones.
  if (count === 1) await deleteExpiredRateLimits();
  return { allowed: count <= max };
}

/**
 * Whether the person has a session from this address. Someone who is guessing
 * from many addresses must not be able to lock the owner out.
 */
async function isOwnAddress(address: string, email: string): Promise<boolean> {
  return Boolean(
    await prisma.session.findFirst({ where: { ipAddress: address, user: { email } }, select: { id: true } })
  );
}

/** Paths that check the password of someone who is signed in. */
const ASKS_PASSWORD = new Set([
  "/change-password",
  "/verify-password",
  "/two-factor/enable",
  "/two-factor/disable",
  "/two-factor/get-totp-uri",
  "/two-factor/generate-backup-codes",
]);

/**
 * The limit for a Better Auth path, or nothing when the path has none. Runs inside
 * Better Auth, so it counts our forms and direct calls to /api/auth alike.
 */
export async function checkAuthRateLimit(
  path: string,
  headers: Headers | undefined,
  email: unknown
): Promise<{ error?: string }> {
  // Set by Playwright: its tests sign in many times from one address.
  if (process.env.E2E_SKIP_AUTH_RATE_LIMIT === "1" && !env.isProduction) return {};

  const address = getClientIdentifier(headers);
  const account = String(email).toLowerCase().trim();
  const checks: [RateLimitAction, string][] = [];
  if (path === "/sign-in/email") {
    checks.push(["login-address", address]);
    checks.push(["login", `${address} ${account}`]);
    checks.push(["login-account", account]);
  }
  if (path === "/sign-up/email") checks.push(["signup", address]);
  if (path === "/send-verification-email") checks.push(["resend-email", address]);
  if (ASKS_PASSWORD.has(path)) {
    checks.push(["own-password", (headers && getSessionCookie(headers)) || address]);
  }
  if (path === "/request-password-reset") checks.push(["forgot-password", address]);

  for (const [action, identifier] of checks) {
    if (!(await checkRateLimit(action, identifier)).allowed) {
      if (action === "login-account" && (await isOwnAddress(address, account))) continue;
      const wait = RATE_LIMITS[action].seconds / MINUTE;
      return { error: `Too many attempts. Please try again in ${wait} minutes.` };
    }
  }
  return {};
}

/** Use through the `with...RateLimit` helpers in `api-helpers`. */
export async function checkApiRateLimit(request: Request): Promise<{ error?: string }> {
  const { allowed } = await checkRateLimit("api", getClientIdentifier(request.headers));
  return allowed ? {} : { error: "Too many requests. Please try again in a minute." };
}

/** Removes the counts whose time is over. Also run every ten minutes by the scheduler. */
export async function deleteExpiredRateLimits(): Promise<number> {
  return prisma.$executeRaw`DELETE FROM "RateLimit" WHERE "resetAt" <= now()`;
}
