import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { VERIFY_EMAIL_PATH } from "@/config/auth-paths";
import { dashboardNav, type DashboardPath } from "@/config/nav";
import { type Permission } from "@/lib/rbac";
import { getPermissionsForRoleAsync } from "@/lib/rbac/role-cache";
import { auth } from "./better-auth";
import { recordError } from "./services/error.service";

/**
 * Stale session cookie + missing DB row, schema drift, or DB reset causes
 * `getSession` to throw. Sign out clears cookies (Better Auth still runs
 * `deleteSessionCookie` even if deleting the row fails).
 */
async function getSessionOrSignOut() {
  const h = await headers();
  try {
    return await auth.api.getSession({ headers: h });
  } catch (error) {
    await recordError(error, { source: "server", kind: "session" });
    try {
      await auth.api.signOut({ headers: h });
    } catch {
      /* ignore */
    }
    return null;
  }
}

function normalizeRole(raw: string | undefined): string {
  return raw && raw.trim() ? raw.trim() : "standard";
}

export type AuthUser = {
  id: string;
  email: string;
  role: string;
  emailVerified: boolean;
  /** The session this request came with. */
  sessionId: string;
};

/** Read once per page, however many parts of it ask. */
export const getAuthUser = cache(async (): Promise<AuthUser | null> => {
  const session = await getSessionOrSignOut();
  if (!session?.user) return null;
  const u = session.user as {
    id: string;
    email: string;
    emailVerified: boolean;
    role?: string;
  };
  return {
    id: u.id,
    email: u.email,
    role: normalizeRole(u.role),
    emailVerified: u.emailVerified,
    sessionId: session.session.id,
  };
});

export async function requireAuth(): Promise<AuthUser> {
  const user = await getAuthUser();
  if (!user) {
    const { redirect } = await import("next/navigation");
    redirect("/login");
    throw new Error("Unreachable");
  }
  return user;
}

/** Use for dashboard and other areas that require a verified email. */
export async function requireVerifiedAuth(): Promise<AuthUser> {
  const user = await requireAuth();
  if (!user.emailVerified) {
    const { redirect } = await import("next/navigation");
    redirect(VERIFY_EMAIL_PATH);
    throw new Error("Unreachable");
  }
  return user;
}

async function requirePermissions(
  permissions: Permission[],
  mode: "all" | "any"
): Promise<AuthUser> {
  const user = await requireVerifiedAuth();
  const own = await getPermissionsForRoleAsync(user.role);
  const allowed =
    mode === "all"
      ? permissions.every((permission) => own.includes(permission))
      : permissions.some((permission) => own.includes(permission));
  if (!allowed) {
    const { redirect } = await import("next/navigation");
    redirect("/forbidden");
    throw new Error("Unreachable");
  }
  return user;
}

/**
 * First line of every page in the menu: verified email and the permission that
 * `src/config/nav.ts` gives to this address. A page below it, such as
 * `/dashboard/invoices/[id]`, passes the address of its menu page.
 */
export function requirePageAccess(href: DashboardPath): Promise<AuthUser> {
  const page = dashboardNav.flatMap(({ items }) => items).find((item) => item.href === href);
  // Never open a page because its permission is missing.
  if (!page?.permission) throw new Error(`No permission for ${href} in src/config/nav.ts`);
  return requirePermissions([page.permission as Permission], "all");
}

/** Verified email and every listed permission. */
export function requireVerifiedAllPermissions(...permissions: Permission[]): Promise<AuthUser> {
  return requirePermissions(permissions, "all");
}

/** Verified email and at least one of the listed permissions. */
export function requireAnyPermission(...permissions: Permission[]): Promise<AuthUser> {
  return requirePermissions(permissions, "any");
}
