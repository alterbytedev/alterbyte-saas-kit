import "server-only";

import { headers } from "next/headers";
import type { NextRequest } from "next/server";

/**
 * In-memory store for rate limit counters.
 * Key: "${action}:${identifier}" (e.g. "login:192.168.1.1")
 * Value: { count, resetAt }
 */
const store = new Map<string, { count: number; resetAt: number }>();

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

export const RATE_LIMITS = {
  login: { maxAttempts: 10, windowMs: WINDOW_MS },
  signup: { maxAttempts: 5, windowMs: WINDOW_MS },
  api: { maxAttempts: 100, windowMs: WINDOW_MS },
  "resend-email": { maxAttempts: 3, windowMs: WINDOW_MS },
  "forgot-password": { maxAttempts: 5, windowMs: WINDOW_MS },
} as const;

/**
 * Returns a best-effort client identifier (IP) from request headers.
 * Used for rate limiting auth actions.
 */
export async function getClientIdentifier(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = h.get("x-real-ip");
  if (realIp) return realIp;
  return "unknown";
}

/**
 * Checks rate limit for the given action and identifier.
 * Returns true if the request is allowed, false if rate limited.
 * Call this at the start of login/signup server actions.
 */
export function checkRateLimit(
  action: keyof typeof RATE_LIMITS,
  identifier: string
): { allowed: boolean } {
  const { maxAttempts, windowMs } = RATE_LIMITS[action];
  const key = `${action}:${identifier}`;
  const now = Date.now();

  let entry = store.get(key);
  if (!entry) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }

  if (now >= entry.resetAt) {
    entry = { count: 1, resetAt: now + windowMs };
    store.set(key, entry);
    return { allowed: true };
  }

  entry.count += 1;
  if (entry.count > maxAttempts) {
    return { allowed: false };
  }
  return { allowed: true };
}

/**
 * Prune expired entries to avoid unbounded memory growth.
 * Call occasionally; we do it on every check for simplicity (O(n) scan).
 */
function pruneExpired(): void {
  const now = Date.now();
  for (const [k, v] of store.entries()) {
    if (now >= v.resetAt) store.delete(k);
  }
}

/**
 * Returns client identifier (IP) from NextRequest headers.
 * Used for rate limiting API routes.
 */
export function getClientIdentifierFromRequest(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp;
  return "unknown";
}

/**
 * Check auth rate limit using client IP. Returns error message if limited.
 * Use at the start of login or signup server action.
 */
export async function checkAuthRateLimit(
  action: keyof typeof RATE_LIMITS
): Promise<{ error?: string }> {
  /** Playwright `webServer` sets this so auth e2e can run repeatedly against a fresh dev server without exhausting the in-memory limiter (client id is often `unknown` locally). */
  if (process.env.E2E_SKIP_AUTH_RATE_LIMIT === "1") {
    return {};
  }
  pruneExpired();
  const identifier = await getClientIdentifier();
  const { allowed } = checkRateLimit(action, identifier);
  if (!allowed) {
    return {
      error: "Too many attempts. Please try again in 15 minutes.",
    };
  }
  return {};
}

/**
 * Check API rate limit using request IP. Returns error message if limited.
 * Use at the start of CRUD API route handlers.
 */
export function checkApiRateLimit(request: NextRequest): { error?: string } {
  pruneExpired();
  const identifier = getClientIdentifierFromRequest(request);
  const { allowed } = checkRateLimit("api", identifier);
  if (!allowed) {
    return {
      error: "Too many requests. Please try again in 15 minutes.",
    };
  }
  return {};
}
