"use server";

import type { Prisma } from "@/generated/prisma";
import type { SiteConfig } from "@/lib/types";
import { prisma } from "./prisma";
import { requireRole } from "./auth";
import { getSiteConfig } from "./site-config";
import { updateSiteConfigSchema } from "@/lib/validation/site-config";
import { adminUpdatePasswordSchema, roleSchema, signupSchema } from "@/lib/validation/user";
import * as argon2 from "argon2";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";

export type AdminActionResult = { error?: string } | void;

export async function updateSiteConfig(
  _prev: unknown,
  formData: FormData
): Promise<AdminActionResult> {
  await requireRole(["admin"]);

  const parsed = updateSiteConfigSchema.safeParse({
    signupEnabled: formData.get("signupEnabled") === "true",
  });

  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  let config = await prisma.siteConfig.findFirst();
  if (!config) {
    config = await prisma.siteConfig.create({
      data: { signupEnabled: parsed.data.signupEnabled },
    });
  } else {
    await prisma.siteConfig.update({
      where: { id: config.id },
      data: { signupEnabled: parsed.data.signupEnabled },
    });
  }

  revalidatePath("/dashboard/admin");
  revalidatePath("/login");
  revalidatePath("/signup");
  revalidatePath("/");
}

export async function addUser(
  _prev: unknown,
  formData: FormData
): Promise<AdminActionResult> {
  await requireRole(["admin"]);

  const parsed = signupSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    role: formData.get("role") ?? "user",
  });

  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const { email, password, role } = parsed.data;
  const normalizedEmail = email.toLowerCase().trim();

  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (existing) {
    return { error: "Email already registered" };
  }

  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
  });

  await prisma.user.create({
    data: {
      id: randomUUID(),
      email: normalizedEmail,
      role,
      passwordHash,
    },
  });

  revalidatePath("/dashboard/admin");
}

export async function updateUserRole(
  userId: string,
  formData: FormData
): Promise<AdminActionResult> {
  await requireRole(["admin"]);

  const role = formData.get("role");
  const parsed = roleSchema.safeParse(role);
  if (!parsed.success) {
    return { error: "Invalid role" };
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    return { error: "User not found" };
  }

  await prisma.user.update({
    where: { id: userId },
    data: { role: parsed.data },
  });

  revalidatePath("/dashboard/admin");
}

export async function deleteUser(userId: string): Promise<AdminActionResult> {
  await requireRole(["admin"]);

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    return { error: "User not found" };
  }

  await prisma.user.delete({
    where: { id: userId },
  });

  revalidatePath("/dashboard/admin");
}

export async function updateUserPassword(
  userId: string,
  formData: FormData
): Promise<AdminActionResult> {
  await requireRole(["admin"]);

  const parsed = adminUpdatePasswordSchema.safeParse({
    newPassword: formData.get("newPassword"),
  });

  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    return { error: "User not found" };
  }

  const passwordHash = await argon2.hash(parsed.data.newPassword, {
    type: argon2.argon2id,
  });

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });

  revalidatePath("/dashboard/admin");
}

export async function getAdminData(): Promise<{
  users: Prisma.UserGetPayload<{ select: { id: true; email: true; role: true } }>[];
  siteConfig: SiteConfig;
  currentUserId: string;
}> {
  const user = await requireRole(["admin"]);
  const [users, siteConfig] = await Promise.all([
    prisma.user.findMany({
      orderBy: { email: "asc" },
      select: {
        id: true,
        email: true,
        role: true,
      },
    }),
    getSiteConfig(),
  ]);

  return {
    users,
    siteConfig,
    currentUserId: user.id,
  };
}
