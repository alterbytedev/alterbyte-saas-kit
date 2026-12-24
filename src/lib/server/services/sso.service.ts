import "server-only";

import { decodeJwt } from "jose";
import { prisma } from "@/lib/server/prisma";
import { isSignupAllowed } from "./tenancy.service";

/** The name of the other website in `Account.providerId`, and in the address it sends people back to. */
export const SSO_PROVIDER = "sso";

/** Reasons to refuse someone, as codes: the sign-in page has the words. */
export type SsoRefusal = "sso_email" | "sso_super_admin" | "sso_closed";

/**
 * Whether someone may come in through the other website. The same rules as for
 * signing up here, and never as a super admin: a mistake in the other website
 * would otherwise open this whole platform.
 */
export async function getRefusal(person: { id?: string; email: string; emailVerified: boolean }, isNew: boolean): Promise<SsoRefusal | null> {
  if (!person.emailVerified) return "sso_email";
  if (isNew) return (await isSignupAllowed(person.email)) ? null : "sso_closed";
  const user = await prisma.user.findUnique({ where: { id: person.id }, select: { superAdmin: true } });
  return user?.superAdmin ? "sso_super_admin" : null;
}

/** What to remember with a new session, so that signing out there can find it. The token was checked when it came in. */
export async function getSsoSession(userId: string): Promise<string | null> {
  const account = await prisma.account.findFirst({ where: { userId, providerId: SSO_PROVIDER }, select: { accountId: true, idToken: true } });
  if (!account) return null;
  const sid = account.idToken ? decodeJwt(account.idToken).sid : undefined;
  return typeof sid === "string" ? sid : account.accountId;
}

/**
 * Someone signed out on the other website. With `sid` only the sessions of that
 * browser end, else all that came through there. A sign-in with a password here
 * goes on: it has nothing to do with the other website.
 */
export async function endSsoSessions({ sub, sid }: { sub?: string; sid?: string }): Promise<number> {
  if (!sub && !sid) return 0; // Would be everyone.
  const { count } = await prisma.session.deleteMany({
    where: {
      ssoSession: sid ?? { not: null },
      ...(sub && { user: { accounts: { some: { providerId: SSO_PROVIDER, accountId: sub } } } }),
    },
  });
  return count;
}
