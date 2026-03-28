"use server";

import type { Prisma } from "@/generated/prisma";
import type { SiteConfig } from "@/lib/types";
import { prisma } from "./prisma";
import { requireAllPermissions } from "./auth";
import { getSiteConfig } from "./site-config";
import {
  getUsers,
  addUser as addUserService,
  updateUserRole as updateUserRoleService,
  updateUserPassword as updateUserPasswordService,
  deleteUser as deleteUserService,
  getUserById,
} from "./services/user.service";
import { roleHasPermission } from "@/lib/rbac";
import { updateSiteConfigSchema } from "@/lib/validation/site-config";
import { adminUpdatePasswordSchema, roleSchema, signupSchema } from "@/lib/validation/user";
import * as argon2 from "argon2";
import { revalidatePath } from "next/cache";

export type AdminActionResult = { error?: string; success?: boolean } | void;

export async function updateSiteConfig(
  _prev: unknown,
  formData: FormData
): Promise<AdminActionResult> {
  await requireAllPermissions("admin:site");

  const parsed = updateSiteConfigSchema.safeParse({
    signupEnabled: formData.get("signupEnabled") === "true",
    forgotPasswordEnabled: formData.get("forgotPasswordEnabled") === "true",
  });

  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  let config = await prisma.siteConfig.findFirst();
  if (!config) {
    config = await prisma.siteConfig.create({
      data: {
        signupEnabled: parsed.data.signupEnabled,
        forgotPasswordEnabled: parsed.data.forgotPasswordEnabled,
      },
    });
  } else {
    await prisma.siteConfig.update({
      where: { id: config.id },
      data: {
        signupEnabled: parsed.data.signupEnabled,
        forgotPasswordEnabled: parsed.data.forgotPasswordEnabled,
      },
    });
  }

  revalidatePath("/dashboard/admin");
  revalidatePath("/login");
  revalidatePath("/signup");
  revalidatePath("/forgot-password");
  revalidatePath("/reset-password");
  revalidatePath("/");
  return { success: true };
}

export async function addUser(
  _prev: unknown,
  formData: FormData
): Promise<AdminActionResult> {
  await requireAllPermissions("admin:users");

  const parsed = signupSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    role: formData.get("role") ?? "standard",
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

  await addUserService({
    email: normalizedEmail,
    role,
    passwordHash,
  });

  revalidatePath("/dashboard/admin");
  return { success: true };
}

export async function updateUserRole(
  userId: string,
  formData: FormData
): Promise<AdminActionResult> {
  await requireAllPermissions("admin:users");

  const role = formData.get("role");
  const parsed = roleSchema.safeParse(role);
  if (!parsed.success) {
    return { error: "Invalid role" };
  }

  const user = await getUserById(userId);
  if (!user) {
    return { error: "User not found" };
  }

  await updateUserRoleService(userId, parsed.data);

  revalidatePath("/dashboard/admin");
  return { success: true };
}

export async function deleteUser(userId: string): Promise<AdminActionResult> {
  await requireAllPermissions("admin:users");

  const user = await getUserById(userId);
  if (!user) {
    return { error: "User not found" };
  }

  await deleteUserService(userId);

  revalidatePath("/dashboard/admin");
}

export async function updateUserPassword(
  userId: string,
  formData: FormData
): Promise<AdminActionResult> {
  await requireAllPermissions("admin:users");

  const parsed = adminUpdatePasswordSchema.safeParse({
    newPassword: formData.get("newPassword"),
  });

  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const user = await getUserById(userId);
  if (!user) {
    return { error: "User not found" };
  }

  const passwordHash = await argon2.hash(parsed.data.newPassword, {
    type: argon2.argon2id,
  });

  await updateUserPasswordService(userId, passwordHash);

  revalidatePath("/dashboard/admin");
  return { success: true };
}

export async function getAdminData(): Promise<{
  users: Prisma.UserGetPayload<{ select: { id: true; email: true; role: true } }>[];
  siteConfig: SiteConfig;
  currentUserId: string;
  canManageSite: boolean;
}> {
  const user = await requireAllPermissions("admin:users");
  const canManageSite = roleHasPermission(user.role, "admin:site");
  const [users, siteConfig] = await Promise.all([
    getUsers(),
    getSiteConfig(),
  ]);

  return {
    users,
    siteConfig,
    currentUserId: user.id,
    canManageSite,
  };
}
