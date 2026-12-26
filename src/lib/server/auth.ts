import "server-only";

import { cache } from "react";
import { cookies, headers } from "next/headers";
import { PATH_HEADER, VERIFY_EMAIL_PATH, WELCOME_PATH } from "@/config/auth-paths";
import { dashboardNav, type DashboardPath } from "@/config/nav";
import { isAllowed, type Permission } from "@/lib/rbac";
import { auth } from "./better-auth";
import { IMPERSONATOR_COOKIE } from "./impersonation";
import { getPermissions } from "./permissions";
import { recordError } from "./services/error.service";
import { findTenant } from "./tenant";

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

export type AuthUser = {
  id: string;
  email: string;
  /** Runs the platform: opens the pages for users, roles, settings and errors. */
  superAdmin: boolean;
  emailVerified: boolean;
  /** Asked for a code after the password. */
  twoFactorEnabled: boolean;
  /** The session this request came with. */
  sessionId: string;
};

/** Whether a super admin looks at the site as the person who is signed in. */
export async function isImpersonated(): Promise<boolean> {
  // Most people never have the cookie, so they do not wait for the check.
  if (!(await cookies()).has(IMPERSONATOR_COOKIE)) return false;
  return (await auth.api.isImpersonating({ headers: await headers() })).active;
}

/** Read once per page, however many parts of it ask. */
export const getAuthUser = cache(async (): Promise<AuthUser | null> => {
  const session = await getSessionOrSignOut();
  if (!session?.user) return null;
  const u = session.user as {
    id: string;
    email: string;
    emailVerified: boolean;
    superAdmin?: boolean | null;
    twoFactorEnabled?: boolean | null;
  };
  return {
    id: u.id,
    email: u.email,
    superAdmin: u.superAdmin === true,
    emailVerified: u.emailVerified,
    twoFactorEnabled: u.twoFactorEnabled === true,
    sessionId: session.session.id,
  };
});

export async function requireAuth(): Promise<AuthUser> {
  const user = await getAuthUser();
  if (!user) {
    const { redirect } = await import("next/navigation");
    const asked = (await headers()).get(PATH_HEADER);
    redirect(asked ? `/login?${new URLSearchParams({ callbackUrl: asked })}` : "/login");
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
  // A super admin can run the platform without being in a tenant.
  if (!user.superAdmin && !(await findTenant(user.id))) {
    const { redirect } = await import("next/navigation");
    redirect(WELCOME_PATH);
    throw new Error("Unreachable");
  }
  const own = await getPermissions(user);
  if (!isAllowed(own, permissions, mode)) {
    const { redirect } = await import("next/navigation");
    redirect("/forbidden");
    throw new Error("Unreachable");
  }
  return user;
}

/**
 * First line of every page in the menu: verified email, a tenant (not for super admins), and the permission that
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
