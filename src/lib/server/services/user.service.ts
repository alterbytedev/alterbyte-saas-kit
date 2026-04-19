import "server-only";

import { randomUUID } from "node:crypto";
import type { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/server/prisma";

export type UserSummary = Prisma.UserGetPayload<{
  select: { id: true; email: true; role: true };
}>;

export async function getUsers(): Promise<UserSummary[]> {
  return prisma.user.findMany({
    orderBy: { email: "asc" },
    select: {
      id: true,
      email: true,
      role: true,
    },
  });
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
    select: { id: true, email: true, role: true },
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
