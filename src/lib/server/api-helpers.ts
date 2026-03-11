import { NextResponse } from "next/server";
import { requireAuth } from "./auth";
import type { z } from "zod";

/**
 * Wraps a route handler to require authentication.
 * Returns 401 if the user is not authenticated.
 */
export function withAuth<Args extends unknown[], R extends Response>(
  handler: (...args: Args) => Promise<R>
): (...args: Args) => Promise<R | NextResponse> {
  return async (...args: Args) => {
    try {
      await requireAuth();
      return handler(...args);
    } catch {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  };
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

  const firstError = parsed.error.errors[0]?.message ?? "Validation failed";
  return { success: false, error: firstError };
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
