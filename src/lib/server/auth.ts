import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { auth } from "./better-auth";

export type AuthUser = {
  id: string;
  email: string;
  role: string;
  emailVerified: boolean;
};

export async function getAuthUser(): Promise<AuthUser | null> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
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
    role: u.role ?? "user",
    emailVerified: u.emailVerified,
  };
}

export const validateRequest = cache(
  async (): Promise<
    | { user: AuthUser; session: { id: string } }
    | { user: null; session: null }
  > => {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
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
        role: u.role ?? "user",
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

export async function requireRole(allowedRoles: string[]) {
  const user = await requireAuth();
  if (!allowedRoles.includes(user.role)) {
    const { redirect } = await import("next/navigation");
    redirect("/dashboard?error=forbidden");
  }
  return user;
}
