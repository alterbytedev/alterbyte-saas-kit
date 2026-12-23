import "server-only";

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { type Permission } from "@/lib/rbac";
import { getPermissionsForRoleAsync } from "@/lib/rbac/role-cache";
import type { AuthUser } from "./auth";
import { getAuthUser } from "./auth";
import { checkApiRateLimit } from "./rate-limit";
import type { z } from "zod";

/** The route function: a second argument only when the route has one. */
type Wrapped<R extends Response, Context> = (
  request: NextRequest,
  ...context: [Context] extends [void] ? [] : [context: Context]
) => Promise<R | NextResponse>;

/** `Context` is the second argument Next.js gives a route: `{ params }` for `[id]` routes. */
type AuthedHandler<R extends Response, Context = void> = (
  request: NextRequest,
  user: AuthUser,
  context: Context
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
    const rateLimitResult = await checkApiRateLimit(request);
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
 * Like withAuth, but passes the user to the handler and needs a verified email.
 * Returns 401 when signed out, 403 when the email is not verified.
 */
export function withAuthUser<R extends Response, Context = void>(
  handler: AuthedHandler<R, Context>
): Wrapped<R, Context> {
  return (async (request: NextRequest, context: Context) => {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!user.emailVerified) {
      return NextResponse.json({ error: "Verify your email first" }, { status: 403 });
    }
    return handler(request, user, context);
  }) as Wrapped<R, Context>;
}

/**
 * Rate limit first, then withAuthUser. Use when the handler needs session user (e.g. userId for ownership).
 */
export function withAuthUserAndRateLimit<R extends Response, Context = void>(
  handler: AuthedHandler<R, Context>
): Wrapped<R, Context> {
  return withRateLimit(withAuthUser(handler)) as Wrapped<R, Context>;
}

/**
 * Authenticated handler restricted by permissions.
 * Use `mode: "all"` (default) when the user must have every permission, or `"any"` for alternates.
 */
export function withPermission<R extends Response, Context = void>(
  permissions: readonly Permission[],
  handler: AuthedHandler<R, Context>,
  options: { mode: "any" | "all" } = { mode: "all" }
): Wrapped<R, Context> {
  return withAuthUser<Response, Context>(async (request: NextRequest, user: AuthUser, context: Context) => {
    const userPerms = await getPermissionsForRoleAsync(user.role);
    const ok =
      options.mode === "any"
        ? permissions.some((p) => userPerms.includes(p))
        : permissions.every((p) => userPerms.includes(p));
    if (!ok) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return handler(request, user, context);
  }) as Wrapped<R, Context>;
}

export function withPermissionAndRateLimit<R extends Response, Context = void>(
  permissions: readonly Permission[],
  handler: AuthedHandler<R, Context>,
  options: { mode: "any" | "all" } = { mode: "all" }
): Wrapped<R, Context> {
  return withRateLimit(withPermission(permissions, handler, options)) as Wrapped<R, Context>;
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
const MAX_SKIP = 100_000;

/**
 * Parses _start and _end query params into safe skip/take for list APIs.
 * Handles NaN and enforces the page size. Past MAX_SKIP the page is empty: counting
 * that far is slow, so a list that long needs a search or a cursor (`listActivity`).
 */
export function parsePagination(searchParams: URLSearchParams): {
  skip: number;
  take: number;
} {
  const _start = searchParams.get("_start");
  const _end = searchParams.get("_end");

  const rawSkip = _start != null ? parseInt(_start, 10) : 0;
  const skip = Number.isNaN(rawSkip) || rawSkip < 0 ? 0 : rawSkip;
  if (skip > MAX_SKIP) return { skip: MAX_SKIP, take: 0 };

  const rawEnd = _end != null ? parseInt(_end, 10) : skip + 10;
  const rawTake = Number.isNaN(rawEnd) ? 10 : Math.max(0, rawEnd - skip);
  const take = Math.min(rawTake, MAX_PAGE_SIZE);

  return { skip, take };
}
