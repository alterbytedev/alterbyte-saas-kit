import "server-only";

import type { Prisma } from "@/generated/prisma";
import type { ListQuery } from "@/lib/server/api-helpers";
import { prisma } from "@/lib/server/prisma";
import type { ActiveTenant, InviteForMe, TenantMemberRow, TenantRow } from "@/lib/types";
import { daysFromNow } from "@/lib/utils";
import { isDuplicate } from "@/lib/server/prisma-errors";
import { changeWithRules, RuleError, type Tx } from "@/lib/server/rules";
import { findSiteConfig } from "@/lib/server/site-config";
import { canRemoveMember, getInviteRoles, isTenantAdmin, type TenantRole } from "@/lib/rbac";

const INVITE_DAYS = 7;

const HAS_ONE = "You are in a tenant already. Leave it first.";

/** The tenant a person is in, or null. */
export async function readTenantOf(userId: string): Promise<ActiveTenant | null> {
  const member = await prisma.tenantMember.findUnique({
    where: { userId },
    select: { role: true, tenant: { select: { id: true, name: true } } },
  });
  return member && { ...member.tenant, role: member.role as TenantRole };
}

/** With a single tenant, it stays the only one, and everyone stays in it. */
async function assertMultiTenant(tx: Tx): Promise<void> {
  if ((await findSiteConfig(tx))?.multiTenant === false) {
    throw new RuleError("Not possible while multi-tenancy is off.");
  }
}

/** A tenant with nobody in it yet, and the invitation for its first admin. */
export async function createTenant(name: string, adminEmail: string): Promise<{ id: string; inviteId: string }> {
  return changeWithRules(async (tx) => {
    await assertMultiTenant(tx);
    const { id, invites } = await tx.tenant.create({
      data: { name, invites: { create: { email: adminEmail, role: "admin", expiresAt: daysFromNow(INVITE_DAYS) } } },
      select: { id: true, invites: { select: { id: true } } },
    });
    return { id, inviteId: invites[0].id };
  });
}

export const TENANT_SORT_FIELDS = ["createdAt", "name"] as const;

/** For super admins: who runs each tenant and how large it is, never what is in it. */
export async function listTenantPage({
  skip, take, sort, order, search,
}: ListQuery<(typeof TENANT_SORT_FIELDS)[number]>): Promise<{ items: TenantRow[]; total: number }> {
  const where: Prisma.TenantWhereInput = search ? { name: { contains: search, mode: "insensitive" } } : {};
  const [items, total] = await Promise.all([
    prisma.tenant.findMany({
      where, orderBy: [{ [sort]: order }, { id: "asc" }], skip, take,
      select: {
        id: true,
        name: true,
        createdAt: true,
        _count: { select: { members: true } },
        members: { where: { role: "admin" }, orderBy: { createdAt: "asc" }, take: 5, select: { user: { select: { email: true } } } },
        invites: { where: { role: "admin", expiresAt: { gt: new Date() } }, take: 5, select: { email: true } },
      },
    }),
    prisma.tenant.count({ where }),
  ]);
  return {
    items: items.map(({ _count, members, invites, ...row }) => ({
      ...row,
      memberCount: _count.members,
      admins: members.map(({ user }) => user.email),
      invitedAdmins: invites.map(({ email }) => email),
    })),
    total,
  };
}

/** Only for super admins: a tenant that is not the one of the person who asks. */
export function findTenantById(id: string) {
  return prisma.tenant.findUnique({ where: { id }, select: { id: true, name: true } });
}

export async function renameTenant(tenantId: string, name: string): Promise<void> {
  await prisma.tenant.update({ where: { id: tenantId }, data: { name } });
}

/** Also deletes everything in it. */
export async function deleteTenant(tenantId: string): Promise<void> {
  await changeWithRules(async (tx) => {
    await assertMultiTenant(tx);
    await tx.tenant.deleteMany({ where: { id: tenantId } });
  });
}

/** For the activity log: said before a change that makes the person or invitation vanish. */
export async function getMemberEmail(tenantId: string, userId: string): Promise<string | undefined> {
  const member = await prisma.tenantMember.findUnique({
    where: { tenantId_userId: { tenantId, userId } },
    select: { user: { select: { email: true } } },
  });
  return member?.user.email;
}

export async function getInviteEmail(tenantId: string, id: string): Promise<string | undefined> {
  return (await prisma.tenantInvite.findFirst({ where: { id, tenantId }, select: { email: true } }))?.email;
}

export async function listMembers(tenantId: string): Promise<TenantMemberRow[]> {
  const members = await prisma.tenantMember.findMany({
    where: { tenantId },
    orderBy: { createdAt: "asc" },
    select: { role: true, user: { select: { id: true, name: true, email: true } } },
  });
  return members.map(({ role, user }) => ({ ...user, role: role as TenantRole }));
}

async function findMember(tx: Tx, tenantId: string, userId: string): Promise<TenantRole> {
  const member = await tx.tenantMember.findUnique({
    where: { tenantId_userId: { tenantId, userId } },
    select: { role: true },
  });
  if (!member) throw new RuleError("This person is not a member any more.");
  return member.role as TenantRole;
}

async function assertAdminLeft(tx: Tx, tenantId: string): Promise<void> {
  if ((await tx.tenantMember.count({ where: { tenantId, role: "admin" } })) === 0) {
    throw new RuleError("There must be an admin. Make someone else admin first.");
  }
}

export async function changeMemberRole(
  tenantId: string,
  userId: string,
  role: TenantRole
): Promise<void> {
  await changeWithRules(async (tx) => {
    await findMember(tx, tenantId, userId);
    await tx.tenantMember.update({
      where: { tenantId_userId: { tenantId, userId } },
      data: { role },
    });
    await assertAdminLeft(tx, tenantId);
  });
}

/** Removes someone, or lets a person leave when `actorId` and `userId` are the same. */
export async function removeMember(tenantId: string, actorId: string, userId: string): Promise<void> {
  await changeWithRules(async (tx) => {
    const target = await findMember(tx, tenantId, userId);
    if (actorId === userId) await assertMultiTenant(tx);
    else if (!canRemoveMember(await findMember(tx, tenantId, actorId), target)) {
      throw new RuleError("You can only remove people whose role is below yours.");
    }
    await tx.tenantMember.deleteMany({ where: { tenantId, userId } });
    await assertAdminLeft(tx, tenantId);
  });
}

/** Before an account is deleted. A tenant with other people in it must keep an admin. An empty one stays. */
export async function leaveBeforeDeletion(tx: Tx, userId: string): Promise<void> {
  const membership = await tx.tenantMember.findUnique({ where: { userId }, select: { tenantId: true } });
  if (!membership) return;
  const { tenantId } = membership;
  await tx.tenantMember.delete({ where: { userId } });
  const left = await tx.tenantMember.findMany({ where: { tenantId }, select: { role: true } });
  if (left.length > 0 && !left.some(({ role }) => isTenantAdmin(role as TenantRole))) {
    throw new RuleError("This person is the only admin. Someone else must become admin first.");
  }
}

export function listInvites(tenantId: string) {
  return prisma.tenantInvite.findMany({
    where: { tenantId, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
    select: { id: true, email: true, role: true, expiresAt: true },
  });
}

/** Invitations for a person. Call it with the verified email of the session only. */
export async function listInvitesFor(email: string): Promise<InviteForMe[]> {
  const invites = await prisma.tenantInvite.findMany({
    where: { email: email.toLowerCase(), expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
    select: { id: true, role: true, tenant: { select: { name: true } } },
  });
  return invites.map(({ id, role, tenant }) => ({
    id,
    role: role as TenantRole,
    tenantName: tenant.name,
  }));
}

/** Inviting the same address again renews the invitation. Returns its id. */
export async function createInvite(
  { id: tenantId, role: actor }: ActiveTenant,
  email: string,
  role: TenantRole
): Promise<string> {
  if (!getInviteRoles(actor).includes(role)) {
    throw new RuleError("You can only invite people with your own role or one below it.");
  }
  const member = await prisma.tenantMember.findFirst({
    where: { tenantId, user: { email } },
    select: { id: true },
  });
  if (member) throw new RuleError("This person is a member already.");
  // Expired addresses are personal data without a purpose.
  await prisma.tenantInvite.deleteMany({ where: { expiresAt: { lt: new Date() } } });

  const expiresAt = daysFromNow(INVITE_DAYS);
  const { id } = await prisma.tenantInvite.upsert({
    where: { tenantId_email: { tenantId, email } },
    create: { tenantId, email, role, expiresAt },
    update: { role, expiresAt },
    select: { id: true },
  });
  return id;
}

export async function deleteInvite(tenantId: string, id: string): Promise<void> {
  await prisma.tenantInvite.deleteMany({ where: { id, tenantId } });
}

/** Returns the tenant. The email must be the verified one of the session. */
export async function acceptInvite(id: string, user: { id: string; email: string }): Promise<{ id: string; name: string }> {
  const mine = { id, email: user.email.toLowerCase() };
  try {
    return await changeWithRules(async (tx) => {
      const invite = await tx.tenantInvite.findFirst({
        where: { ...mine, expiresAt: { gt: new Date() } },
        select: { tenantId: true, role: true, tenant: { select: { id: true, name: true } } },
      });
      if (!invite) throw new RuleError("This invitation has expired or was withdrawn.");
      await tx.tenantMember.create({
        data: {
          tenantId: invite.tenantId,
          userId: user.id,
          role: invite.role,
        },
      });
      await tx.tenantInvite.delete({ where: { id } });
      return invite.tenant;
    });
  } catch (error) {
    if (isDuplicate(error)) throw new RuleError(HAS_ONE);
    throw error;
  }
}

/** False when it was not theirs. */
export async function declineInvite(id: string, email: string): Promise<boolean> {
  const { count } = await prisma.tenantInvite.deleteMany({ where: { id, email: email.toLowerCase() } });
  return count > 0;
}
