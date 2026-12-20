"use server";

import type { Prisma } from "@/generated/prisma";
import type { RoleSummary, SiteConfig } from "@/lib/types";
import { prisma } from "./prisma";
import { withActionPermission } from "./action-helpers";
import { getSiteConfig } from "./site-config";
import {
  getUsers,
  addUser as addUserService,
  updateUserRole as updateUserRoleService,
  updateUserPassword as updateUserPasswordService,
  deleteUser as deleteUserService,
  getUserById,
} from "./services/user.service";
import {
  getRolesWithCounts,
  getRoleById,
  createRoleInDb,
  updateRoleInDb,
  deleteRoleInDb,
} from "./services/role.service";
import { getPermissionsForRoleAsync } from "@/lib/rbac/role-cache";
import { updateSiteConfigSchema } from "@/lib/validation/site-config";
import { adminUpdatePasswordSchema, dynamicRoleSchema, signupSchema } from "@/lib/validation/user";
import * as argon2 from "argon2";
import { revalidatePath } from "next/cache";
import { z } from "zod";

export type AdminActionResult = { error?: string; success?: boolean; data?: unknown } | void;

export async function updateSiteConfig(
  _prev: unknown,
  formData: FormData
): Promise<AdminActionResult> {
  return withActionPermission(["admin:site"], async () => {
    const parsed = updateSiteConfigSchema.safeParse({
      signupEnabled: formData.get("signupEnabled") === "true",
      forgotPasswordEnabled: formData.get("forgotPasswordEnabled") === "true",
    });

    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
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
  });
}

export async function addUser(
  _prev: unknown,
  formData: FormData
): Promise<AdminActionResult> {
  return withActionPermission(["admin:users"], async () => {
    const parsed = signupSchema.safeParse({
      email: formData.get("email"),
      password: formData.get("password"),
      role: formData.get("role") ?? "standard",
    });

    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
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

    const newUser = await addUserService({
      email: normalizedEmail,
      role,
      passwordHash,
    });

    revalidatePath("/dashboard/admin");
    return { success: true, data: newUser };
  });
}

export async function updateUserRole(
  userId: string,
  formData: FormData
): Promise<AdminActionResult> {
  return withActionPermission(["admin:users"], async () => {
    const role = formData.get("role");
    const parsed = dynamicRoleSchema.safeParse(role);
    if (!parsed.success) {
      return { error: "Invalid role" };
    }

    const roleExists = await prisma.role.findUnique({ where: { name: parsed.data } });
    if (!roleExists) {
      return { error: "Role not found" };
    }

    const user = await getUserById(userId);
    if (!user) {
      return { error: "User not found" };
    }

    await updateUserRoleService(userId, parsed.data);

    revalidatePath("/dashboard/admin");
    return { success: true };
  });
}

export async function deleteUser(userId: string): Promise<AdminActionResult> {
  return withActionPermission(["admin:users"], async () => {
    const user = await getUserById(userId);
    if (!user) {
      return { error: "User not found" };
    }

    await deleteUserService(userId);

    revalidatePath("/dashboard/admin");
  });
}

export async function updateUserPassword(
  userId: string,
  formData: FormData
): Promise<AdminActionResult> {
  return withActionPermission(["admin:users"], async () => {
    const parsed = adminUpdatePasswordSchema.safeParse({
      newPassword: formData.get("newPassword"),
    });

    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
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
  });
}

export async function getAdminData(): Promise<{
  users: Prisma.UserGetPayload<{ select: { id: true; email: true; role: true } }>[];
  roles: RoleSummary[];
  siteConfig: SiteConfig;
  currentUserId: string;
  canManageSite: boolean;
}> {
  return withActionPermission(["admin:users"], async (user) => {
    const userPerms = await getPermissionsForRoleAsync(user.role);
    const canManageSite = userPerms.includes("admin:site");
    const [users, roles, siteConfig] = await Promise.all([
      getUsers(),
      getRolesWithCounts(),
      getSiteConfig(),
    ]);

    return {
      users,
      roles,
      siteConfig,
      currentUserId: user.id,
      canManageSite,
    };
  });
}

const createRoleSchema = z.object({
  name: dynamicRoleSchema,
  label: z.string().min(1).max(100),
  permissions: z.array(z.string()).min(0),
});

export async function createRole(
  _prev: unknown,
  formData: FormData
): Promise<AdminActionResult> {
  return withActionPermission(["admin:site"], async () => {
    const parsed = createRoleSchema.safeParse({
      name: formData.get("name"),
      label: formData.get("label"),
      permissions: formData.getAll("permissions"),
    });

    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }

    const existing = await prisma.role.findUnique({ where: { name: parsed.data.name } });
    if (existing) {
      return { error: "A role with this name already exists" };
    }

    const newRole = await createRoleInDb({ name: parsed.data.name, label: parsed.data.label, permissionKeys: parsed.data.permissions });
    revalidatePath("/dashboard/admin");
    return { success: true, data: newRole };
  });
}

const updateRoleSchema = z.object({
  label: z.string().min(1).max(100),
  permissions: z.array(z.string()).min(0),
});

export async function updateRole(
  roleId: string,
  formData: FormData
): Promise<AdminActionResult> {
  return withActionPermission(["admin:site"], async () => {
    const parsed = updateRoleSchema.safeParse({
      label: formData.get("label"),
      permissions: formData.getAll("permissions"),
    });

    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }

    const role = await getRoleById(roleId);
    if (!role) {
      return { error: "Role not found" };
    }

    await updateRoleInDb(roleId, parsed.data.label, parsed.data.permissions);
    revalidatePath("/dashboard/admin");
    return { success: true };
  });
}

export async function deleteRole(roleId: string): Promise<AdminActionResult> {
  return withActionPermission(["admin:site"], async () => {
    const role = await getRoleById(roleId);
    if (!role) {
      return { error: "Role not found" };
    }

    if (role.isSystem) {
      return { error: "System roles cannot be deleted" };
    }

    const userCount = await prisma.user.count({ where: { role: role.name } });
    if (userCount > 0) {
      return { error: `Cannot delete role with ${userCount} assigned user(s)` };
    }

    await deleteRoleInDb(roleId);
    revalidatePath("/dashboard/admin");
    return { success: true };
  });
}

export async function getRoles(): Promise<RoleSummary[]> {
  return withActionPermission(["admin:site"], () => getRolesWithCounts());
}
