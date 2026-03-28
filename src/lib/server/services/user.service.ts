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
}): Promise<void> {
  await prisma.user.create({
    data: {
      id: randomUUID(),
      email: data.email,
      role: data.role,
      passwordHash: data.passwordHash,
    },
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
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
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
