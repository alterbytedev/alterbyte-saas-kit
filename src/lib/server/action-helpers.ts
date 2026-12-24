import "server-only";

import type { ActionResult } from "@/lib/forms";
import type { Permission } from "@/lib/rbac";
import { requireAnyPermission, requireVerifiedAllPermissions, type AuthUser } from "./auth";
import { RuleError } from "./rules";

export type { ActionResult };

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

/** Runs a change in an action. When a rule forbids it, its message is the answer; other errors go on to the log. */
export async function showRules(change: () => Promise<ActionResult>): Promise<ActionResult> {
  try {
    return (await change()) ?? { success: true };
  } catch (error) {
    if (error instanceof RuleError) return { error: error.message };
    throw error;
  }
}
