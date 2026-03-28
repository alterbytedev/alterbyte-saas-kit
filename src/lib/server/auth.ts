import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { VERIFY_EMAIL_PATH } from "@/config/auth-paths";
import { roleSchema, type Role } from "@/lib/validation/user";
import { auth } from "./better-auth";

/**
 * Stale session cookie + missing DB row, schema drift, or DB reset causes
 * `getSession` to throw. Sign out clears cookies (Better Auth still runs
 * `deleteSessionCookie` even if deleting the row fails).
 */
async function getSessionOrSignOut() {
  const h = await headers();
  try {
    return await auth.api.getSession({ headers: h });
  } catch {
    try {
      await auth.api.signOut({ headers: h });
    } catch {
      /* ignore */
    }
    return null;
  }
}

function normalizeRole(raw: string | undefined): Role {
  const parsed = roleSchema.safeParse(raw ?? "user");
  return parsed.success ? parsed.data : "user";
}

export type AuthUser = {
  id: string;
  email: string;
  role: Role;
  emailVerified: boolean;
};

export async function getAuthUser(): Promise<AuthUser | null> {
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
  };
}

export const validateRequest = cache(
  async (): Promise<
    | { user: AuthUser; session: { id: string } }
    | { user: null; session: null }
  > => {
    const session = await getSessionOrSignOut();
    if (!session?.user || !session.session) {
      return { user: null, session: null };
    }
    const u = session.user as {
      id: string;
      email: string;
      emailVerified: boolean;
      role?: string;
    };
    return {
      user: {
        id: u.id,
        email: u.email,
        role: normalizeRole(u.role),
        emailVerified: u.emailVerified,
      },
      session: { id: session.session.id },
    };
  }
);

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

export async function requireRole(allowedRoles: readonly Role[]) {
  const user = await requireAuth();
  if (!allowedRoles.includes(user.role)) {
    const { redirect } = await import("next/navigation");
    redirect("/dashboard?error=forbidden");
  }
  return user;
}
