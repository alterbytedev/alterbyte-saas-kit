import "server-only";

import { randomUUID } from "node:crypto";
import type { Prisma } from "@/generated/prisma";
import type { ListQuery } from "@/lib/server/api-helpers";
import { prisma } from "@/lib/server/prisma";
import { changeWithRules, RuleError, type Tx } from "@/lib/server/rules";
import { addToOnlyTenant } from "./tenancy.service";
import { leaveBeforeDeletion } from "./tenant.service";
import { MAX_NAME } from "@/lib/validation/user";
import { daysFromNow } from "@/lib/utils";
import type { UserOverview, UserSummary } from "@/lib/types";

const userSummarySelect = {
  id: true,
  name: true,
  email: true,
  superAdmin: true,
  emailVerified: true,
  createdAt: true,
  updatedAt: true,
  // The name and the role, never what is in the tenant.
  membership: { select: { role: true, tenant: { select: { name: true } } } },
} satisfies Prisma.UserSelect;

export const USER_SORT_FIELDS = ["createdAt", "name", "email"] as const;

export interface UserQuery extends ListQuery<(typeof USER_SORT_FIELDS)[number]> {
  /** A role in a tenant, or "none" for people without one. */
  role?: string;
  superAdmin?: boolean;
  verified?: boolean;
}

export async function listUserPage({ skip, take, sort, order, search, role, superAdmin, verified }: UserQuery) {
  const contains = { contains: search, mode: "insensitive" as const };
  const where: Prisma.UserWhereInput = {
    ...(search && { OR: [{ name: contains }, { email: contains }] }),
    // Super admins are above the roles, so they are only in the list of their own.
    ...(role && { membership: role === "none" ? null : { role } }),
    superAdmin: role ? false : superAdmin,
    emailVerified: verified,
  };
  const [items, total] = await Promise.all([
    // The id keeps people with the same value in their place from page to page.
    prisma.user.findMany({ where, orderBy: [{ [sort]: order }, { id: "asc" }], skip, take, select: userSummarySelect }),
    prisma.user.count({ where }),
  ]);
  return { items, total };
}

/** Figures and newest accounts for the dashboard overview. */
export async function getUserOverview(newestCount = 8): Promise<UserOverview> {
  const since = daysFromNow(-30);
  const [total, pending, recent, tenants, superAdmins, byRole, newest] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { emailVerified: false } }),
    prisma.user.count({ where: { createdAt: { gte: since } } }),
    prisma.tenant.count(),
    prisma.user.count({ where: { superAdmin: true } }),
    prisma.tenantMember.groupBy({ by: ["role"], where: { user: { superAdmin: false } }, _count: true }),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: newestCount,
      select: userSummarySelect,
    }),
  ]);
  const ranks = { ...Object.fromEntries(byRole.map(({ role, _count }) => [role, _count])), "super-admin": superAdmins };
  return { total, pending, recent, tenants, ranks, newest };
}

/** Without a password: nobody can sign in until the person chose one with the emailed link. */
export async function addUser(email: string): Promise<UserSummary> {
  const name = email.split("@")[0].slice(0, MAX_NAME) || "User";
  return changeWithRules(async (tx) => {
    const user = await tx.user.create({
      data: { id: randomUUID(), name, email, emailVerified: false },
      select: userSummarySelect,
    });
    await addToOnlyTenant(tx, [user]);
    return user;
  });
}

export function findUser(id: string) {
  return prisma.user.findUnique({ where: { id }, select: { id: true, email: true } });
}

/**
 * Runs a change and undoes it when it would leave no super admin. Someone who
 * did not verify their email cannot get in, so they do not count.
 */
function keepSuperAdmin(change: (tx: Tx) => Promise<void>): Promise<void> {
  return changeWithRules(async (tx) => {
    const count = () => tx.user.count({ where: { superAdmin: true, emailVerified: true } });
    const before = await count();
    await change(tx);
    if (before > 0 && (await count()) === 0) {
      throw new RuleError("The platform needs a super admin. Make someone else super admin first.");
    }
  });
}

export function setSuperAdmin(userId: string, superAdmin: boolean): Promise<void> {
  return keepSuperAdmin(async (tx) => {
    await tx.user.update({ where: { id: userId }, data: { superAdmin } });
  });
}

/** Refused for the only admin of a tenant with other people in it. */
export function deleteUser(userId: string): Promise<void> {
  return keepSuperAdmin(async (tx) => {
    await leaveBeforeDeletion(tx, userId);
    await tx.user.delete({ where: { id: userId } });
  });
}
