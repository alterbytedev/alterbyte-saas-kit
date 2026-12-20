import "server-only";

import { type Permission } from "@/lib/rbac";
import { requireAnyPermission, requireVerifiedAllPermissions, type AuthUser } from "./auth";

export type ActionResult<T = unknown> = { error?: string; success?: boolean; data?: T } | void;

/**
 * Wraps a Server Action body to enforce permission checks before execution.
 * Needs a verified email and every listed permission (use mode "any" for at-least-one).
 * Redirects to /forbidden on failure — same behaviour as page-level guards.
 */
export async function withActionPermission<T>(
  permissions: Permission[],
  fn: (user: AuthUser) => Promise<T>,
  options: { mode: "any" | "all" } = { mode: "all" }
): Promise<T> {
  const user =
    options.mode === "any"
      ? await requireAnyPermission(...permissions)
      : await requireVerifiedAllPermissions(...permissions);
  return fn(user);
}
