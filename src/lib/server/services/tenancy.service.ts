import "server-only";

import { prisma } from "@/lib/server/prisma";
import { changeWithRules, RuleError, type Tx } from "@/lib/server/rules";
import { findSiteConfig, isSignupEnabled } from "@/lib/server/site-config";
import { listInvitesFor } from "./tenant.service";

/**
 * Many tenants or one. With one, the code stays the same: rows still carry a
 * `tenantId`, and everyone is a member of the only tenant there is.
 */

/** Whether this address may have an account. Someone who is invited may, also when sign-up is closed. */
export async function isSignupAllowed(email: unknown): Promise<boolean> {
  if (await isSignupEnabled()) return true;
  return typeof email === "string" && (await listInvitesFor(email.trim())).length > 0;
}

/**
 * Makes new people a member of the only tenant. An invitation decides the role,
 * else the one from Site settings. Does nothing while there can be many tenants.
 */
export async function addToOnlyTenant(tx: Tx, users: readonly { id: string; email: string }[]): Promise<void> {
  const config = await findSiteConfig(tx);
  if (!config || config.multiTenant || users.length === 0) return;
  const tenant = await tx.tenant.findFirst({ orderBy: { createdAt: "asc" }, select: { id: true } });
  if (!tenant) return;

  // All: one per person who joins.
  const invites = await tx.tenantInvite.findMany({
    where: { tenantId: tenant.id, email: { in: users.map(({ email }) => email.toLowerCase()) }, expiresAt: { gt: new Date() } },
    select: { id: true, email: true, role: true },
  });
  const inviteOf = new Map(invites.map((invite) => [invite.email, invite]));
  const answered = users.flatMap(({ email }) => inviteOf.get(email.toLowerCase())?.id ?? []);
  await tx.tenantMember.createMany({
    data: users.map(({ id, email }) => ({
      userId: id,
      tenantId: tenant.id,
      role: inviteOf.get(email.toLowerCase())?.role ?? config.newUserRole,
    })),
    skipDuplicates: true,
  });
  if (answered.length > 0) await tx.tenantInvite.deleteMany({ where: { id: { in: answered } } });
}

/** After someone signed up. */
export function joinOnlyTenant(user: { id: string; email: string }): Promise<void> {
  return changeWithRules((tx) => addToOnlyTenant(tx, [user]));
}

/**
 * Switches between many tenants and one, and sets sign-up to what fits: open for
 * one, by invitation for many. Never merges tenants, so it refuses to go to one
 * while there are more. Super admins without a tenant stay outside.
 */
export async function setMultiTenant(multiTenant: boolean): Promise<void> {
  await changeWithRules(async (tx) => {
    const config = await findSiteConfig(tx);
    if (!config || config.multiTenant === multiTenant) return;
    if (!multiTenant) {
      const tenants = await tx.tenant.findMany({ orderBy: { createdAt: "asc" }, take: 4, select: { name: true } });
      if (tenants.length === 0) throw new RuleError("Create the tenant that everyone will work in first.");
      if (tenants.length > 1) {
        const names = tenants.slice(0, 3).map(({ name }) => `“${name}”`).join(", ");
        throw new RuleError(`There is more than one tenant: ${names}${tenants.length > 3 ? " and more" : ""}. Delete all but one first.`);
      }
    }
    await tx.siteConfig.update({ where: { id: config.id }, data: { multiTenant, signupEnabled: !multiTenant } });
    const waiting = { superAdmin: false, membership: null };
    // All: everyone joins, once, when a super admin switches.
    await addToOnlyTenant(tx, await tx.user.findMany({ where: waiting, select: { id: true, email: true } }));
  });
}

/** How many people would join when multi-tenancy goes off. */
export function countPeopleWithoutTenant(): Promise<number> {
  return prisma.user.count({ where: { superAdmin: false, membership: null } });
}
