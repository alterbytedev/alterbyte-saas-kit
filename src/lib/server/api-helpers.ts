import "server-only";

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { type Permission } from "@/lib/rbac";
import { getPermissionsForRoleAsync } from "@/lib/rbac/role-cache";
import type { AuthUser } from "./auth";
import { getAuthUser } from "./auth";
import { checkApiRateLimit } from "./rate-limit";
import type { z } from "zod";

type AuthedHandler<R extends Response> = (
  request: NextRequest,
  user: AuthUser
) => Promise<R>;

/**
 * Wraps a route handler to require authentication.
 * Returns 401 if the user is not authenticated.
 */
export function withAuth<Args extends unknown[], R extends Response>(
  handler: (...args: Args) => Promise<R>
): (...args: Args) => Promise<R | NextResponse> {
  return async (...args: Args) => {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return handler(...args);
  };
}

/**
 * Wraps a route handler to enforce API rate limiting by IP.
 * Returns 429 if the client exceeds the rate limit.
 */
export function withRateLimit<Args extends unknown[], R extends Response>(
  handler: (...args: Args) => Promise<R>
): (...args: Args) => Promise<R | NextResponse> {
  return async (...args: Args) => {
    const request = args[0] as NextRequest;
    const rateLimitResult = checkApiRateLimit(request);
    if (rateLimitResult.error) {
      return NextResponse.json(
        { error: rateLimitResult.error },
        { status: 429 }
      );
    }
    return handler(...args);
  };
}

/**
 * Combines rate limiting and auth. Use for CRUD API routes.
 * Rate limit is checked first, then authentication.
 */
export function withAuthAndRateLimit<Args extends unknown[], R extends Response>(
  handler: (...args: Args) => Promise<R>
): (...args: Args) => Promise<R | NextResponse> {
  return withRateLimit(withAuth(handler));
}

/**
 * Like withAuth, but passes the authenticated user to the handler (no second getAuthUser call).
 * Returns 401 if the user is not authenticated.
 */
export function withAuthUser<R extends Response>(
  handler: AuthedHandler<R>
): (request: NextRequest) => Promise<R | NextResponse> {
  return async (request: NextRequest) => {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return handler(request, user);
  };
}

/**
 * Rate limit first, then withAuthUser. Use when the handler needs session user (e.g. userId for ownership).
 */
export function withAuthUserAndRateLimit<R extends Response>(
  handler: AuthedHandler<R>
): (request: NextRequest) => Promise<R | NextResponse> {
  return withRateLimit(withAuthUser(handler));
}

/**
 * Authenticated handler restricted to allowed roles. Returns 403 if the role does not match.
 */
export function withRole<R extends Response>(
  allowedRoles: readonly string[],
  handler: AuthedHandler<R>
): (request: NextRequest) => Promise<R | NextResponse> {
  return withAuthUser(async (request, user) => {
    if (!allowedRoles.includes(user.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return handler(request, user);
  });
}

/**
 * Rate limit, then role-restricted authenticated handler.
 */
export function withRoleAndRateLimit<R extends Response>(
  allowedRoles: readonly string[],
  handler: AuthedHandler<R>
): (request: NextRequest) => Promise<R | NextResponse> {
  return withRateLimit(withRole(allowedRoles, handler));
}

/**
 * Authenticated handler restricted by permissions.
 * Use `mode: "all"` (default) when the user must have every permission, or `"any"` for alternates.
 */
export function withPermission<R extends Response>(
  permissions: readonly Permission[],
  handler: AuthedHandler<R>,
  options: { mode: "any" | "all" } = { mode: "all" }
): (request: NextRequest) => Promise<R | NextResponse> {
  return withAuthUser(async (request, user) => {
    const userPerms = await getPermissionsForRoleAsync(user.role);
    const ok =
      options.mode === "any"
        ? permissions.some((p) => userPerms.includes(p))
        : permissions.every((p) => userPerms.includes(p));
    if (!ok) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return handler(request, user);
  });
}

export function withPermissionAndRateLimit<R extends Response>(
  permissions: readonly Permission[],
  handler: AuthedHandler<R>,
  options: { mode: "any" | "all" } = { mode: "all" }
): (request: NextRequest) => Promise<R | NextResponse> {
  return withRateLimit(withPermission(permissions, handler, options));
}

/**
 * Parses and validates request body with a Zod schema.
 */
export function parseBody<T>(
  schema: z.ZodSchema<T>,
  body: unknown
):
  | { success: true; data: T }
  | { success: false; error: string } {
  const parsed = schema.safeParse(body);

  if (parsed.success) {
    return { success: true, data: parsed.data };
  }

  const firstError = parsed.error.issues[0]?.message ?? "Validation failed";
  return { success: false, error: firstError };
}

/** CUID format: 25 chars, starts with 'c', alphanumeric. */
const CUID_REGEX = /^c[a-z0-9]{24}$/i;

/**
 * Validates that id is a valid CUID format. Returns error message if invalid.
 */
export function validateCuid(id: string): { valid: true } | { valid: false; error: string } {
  if (!id || typeof id !== "string") {
    return { valid: false, error: "Invalid id" };
  }
  if (!CUID_REGEX.test(id)) {
    return { valid: false, error: "Invalid id format" };
  }
  return { valid: true };
}

/**
 * Check if an error is Prisma P2025 (record not found).
 */
export function isPrismaNotFoundError(e: unknown): boolean {
  return (
    e !== null &&
    typeof e === "object" &&
    "code" in e &&
    (e as { code: string }).code === "P2025"
  );
}

const MAX_PAGE_SIZE = 100;
const MAX_SKIP = 10_000;

/**
 * Parses _start and _end query params into safe skip/take for list APIs.
 * Handles NaN, enforces max page size and bounds skip to prevent DoS.
 */
export function parsePagination(searchParams: URLSearchParams): {
  skip: number;
  take: number;
} {
  const _start = searchParams.get("_start");
  const _end = searchParams.get("_end");

  const rawSkip = _start != null ? parseInt(_start, 10) : 0;
  const skip = Number.isNaN(rawSkip) || rawSkip < 0 ? 0 : Math.min(rawSkip, MAX_SKIP);

  const rawEnd = _end != null ? parseInt(_end, 10) : skip + 10;
  const rawTake = Number.isNaN(rawEnd) ? 10 : Math.max(0, rawEnd - skip);
  const take = Math.min(rawTake, MAX_PAGE_SIZE);

  return { skip, take };
}
