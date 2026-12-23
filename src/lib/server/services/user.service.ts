import "server-only";

import { randomUUID } from "node:crypto";
import type { Prisma } from "@/generated/prisma";
import type { ListQuery } from "@/lib/server/api-helpers";
import { prisma } from "@/lib/server/prisma";
import { MAX_NAME } from "@/lib/validation/user";
import { daysFromNow } from "@/lib/utils";
import type { UserOverview, UserSummary } from "@/lib/types";

const userSummarySelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  emailVerified: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

/** The plain client, or the transaction the caller is in. */
type Db = Prisma.TransactionClient;

export const USER_SORT_FIELDS = ["createdAt", "name", "email", "role"] as const;

export interface UserQuery extends ListQuery<(typeof USER_SORT_FIELDS)[number]> {
  role?: string;
  verified?: boolean;
}

export async function listUserPage({ skip, take, sort, order, search, role, verified }: UserQuery) {
  const contains = { contains: search, mode: "insensitive" as const };
  const where: Prisma.UserWhereInput = {
    ...(search && { OR: [{ name: contains }, { email: contains }] }),
    role,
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
  const [total, pending, recent, newest] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { emailVerified: false } }),
    prisma.user.count({ where: { createdAt: { gte: since } } }),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: newestCount,
      select: userSummarySelect,
    }),
  ]);
  return { total, pending, recent, newest };
}

/** Without a password: nobody can sign in until the person chose one with the emailed link. */
export async function addUser(data: {
  email: string;
  role: string;
}, db: Db = prisma): Promise<UserSummary> {
  const id = randomUUID();
  const name = data.email.split("@")[0].slice(0, MAX_NAME) || "User";
  return db.user.create({
    data: {
      id,
      name,
      email: data.email,
      role: data.role,
      emailVerified: false,
    },
    select: userSummarySelect,
  });
}

export async function updateUserRole(
  userId: string,
  role: string,
  db: Db = prisma
): Promise<void> {
  await db.user.update({
    where: { id: userId },
    data: { role },
  });
}

export async function deleteUser(userId: string, db: Db = prisma): Promise<void> {
  await db.user.delete({
    where: { id: userId },
  });
}
