import "server-only";

import { randomUUID } from "node:crypto";
import type { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/server/prisma";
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

export async function getUsers(): Promise<UserSummary[]> {
  return prisma.user.findMany({
    orderBy: { email: "asc" },
    select: userSummarySelect,
  });
}

const NEW_USER_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

/** Figures and newest accounts for the dashboard overview. */
export async function getUserOverview(newestCount = 8): Promise<UserOverview> {
  const since = new Date(Date.now() - NEW_USER_WINDOW_MS);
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

export async function addUser(data: {
  email: string;
  role: string;
  passwordHash: string;
}): Promise<UserSummary> {
  const id = randomUUID();
  const name = data.email.split("@")[0] || "User";
  return prisma.user.create({
    data: {
      id,
      name,
      email: data.email,
      role: data.role,
      emailVerified: false,
      accounts: {
        create: {
          id: randomUUID(),
          accountId: id,
          providerId: "credential",
          password: data.passwordHash,
        },
      },
    },
    select: userSummarySelect,
  });
}

export async function updateUserRole(
  userId: string,
  role: string
): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { role },
  });
}

export async function updateUserPassword(
  userId: string,
  passwordHash: string
): Promise<void> {
  const existing = await prisma.account.findFirst({
    where: { userId, providerId: "credential" },
  });
  if (existing) {
    await prisma.account.update({
      where: { id: existing.id },
      data: { password: passwordHash },
    });
    return;
  }
  await prisma.account.create({
    data: {
      id: randomUUID(),
      accountId: userId,
      providerId: "credential",
      userId,
      password: passwordHash,
    },
  });
}

export async function deleteUser(userId: string): Promise<void> {
  await prisma.user.delete({
    where: { id: userId },
  });
}

export async function getUserById(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
  });
}
