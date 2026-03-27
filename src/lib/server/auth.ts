import { Lucia, TimeSpan } from "lucia";
import { PrismaAdapter } from "@lucia-auth/adapter-prisma";
import { prisma } from "./prisma";
import { cache } from "react";
import { cookies } from "next/headers";

const adapter = new PrismaAdapter(prisma.session, prisma.user);

/** Session validity: 2 weeks; cookie expires with session to limit impact of stolen cookies. */
const SESSION_MAX_AGE = new TimeSpan(2, "w");

export const auth = new Lucia(adapter, {
  sessionExpiresIn: SESSION_MAX_AGE,
  sessionCookie: {
    expires: true,
    attributes: {
      secure: process.env.NODE_ENV === "production",
    },
  },
  getUserAttributes: (attributes) => ({
    email: attributes.email,
    role: attributes.role,
    emailVerified: attributes.emailVerified,
  }),
});

export type Auth = typeof auth;

export const validateRequest = cache(
  async (): Promise<
    | { user: { id: string; email: string; role: string; emailVerified: boolean }; session: { id: string } }
    | { user: null; session: null }
  > => {
    const sessionId = (await cookies()).get(auth.sessionCookieName)?.value ?? null;
    if (!sessionId) {
      return { user: null, session: null };
    }

    const result = await auth.validateSession(sessionId);

    try {
      if (result.session?.fresh) {
        const sessionCookie = auth.createSessionCookie(result.session.id);
        (await cookies()).set(
          sessionCookie.name,
          sessionCookie.value,
          sessionCookie.attributes
        );
      }
      if (!result.session) {
        const sessionCookie = auth.createBlankSessionCookie();
        (await cookies()).set(
          sessionCookie.name,
          sessionCookie.value,
          sessionCookie.attributes
        );
      }
    } catch {
      // Ignore cookie errors during static rendering
    }

    if (!result.session || !result.user) {
      return { user: null, session: null };
    }

    return {
      user: result.user as { id: string; email: string; role: string; emailVerified: boolean },
      session: { id: result.session.id },
    };
  }
);

export async function requireAuth(): Promise<{
  id: string;
  email: string;
  role: string;
  emailVerified: boolean;
}> {
  const { user } = await validateRequest();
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

declare module "lucia" {
  interface Register {
    Lucia: Auth;
    DatabaseUserAttributes: {
      email: string;
      role: string;
      passwordHash: string;
      emailVerified: boolean;
    };
    DatabaseSessionAttributes: Record<string, never>;
  }
}
