"use server";

import type { RoleSummary, UserSummary } from "@/lib/types";
import { prisma } from "./prisma";
import { withActionPermission } from "./action-helpers";
import {
  getUsers,
  addUser as addUserService,
  updateUserRole as updateUserRoleService,
  updateUserPassword as updateUserPasswordService,
  deleteUser as deleteUserService,
  endSessions,
} from "./services/user.service";
import {
  getRolesWithCounts,
  getRoleById,
  createRoleInDb,
  updateRoleInDb,
  deleteRoleInDb,
} from "./services/role.service";
import { AccessError, assertCanGive, assertCanManageUser, changeAccess } from "./services/access.service";
import { FULL_ACCESS_ROLE, PERMISSIONS } from "@/lib/rbac";
import { getPermissionsForRoleAsync } from "@/lib/rbac/role-cache";
import { updateSiteConfigSchema } from "@/lib/validation/site-config";
import { adminUpdatePasswordSchema, dynamicRoleSchema, signupSchema } from "@/lib/validation/user";
import * as argon2 from "argon2";
import { revalidatePath } from "next/cache";
import { z } from "zod";

export type AdminActionResult = { error?: string; success?: boolean; data?: unknown } | void;

/** Runs a change to users or roles. A rule that forbids it becomes the message to show. */
async function applyAccessChange(
  change: Parameters<typeof changeAccess>[0]
): Promise<{ success: true; data?: unknown } | { error: string }> {
  try {
    const data = await changeAccess(change);
    revalidatePath("/dashboard/admin", "layout");
    return data === undefined ? { success: true } : { success: true, data };
  } catch (error) {
    if (error instanceof AccessError) return { error: error.message };
    throw error;
  }
}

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

    revalidatePath("/dashboard/admin", "layout");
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
  return withActionPermission(["admin:users"], async (actor) => {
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

    return applyAccessChange(async (tx) => {
      await assertCanGive(tx, actor, role);
      return addUserService({ email: normalizedEmail, role, passwordHash }, tx);
    });
  });
}

export async function updateUserRole(
  userId: string,
  formData: FormData
): Promise<AdminActionResult> {
  return withActionPermission(["admin:users"], async (actor) => {
    const role = formData.get("role");
    const parsed = dynamicRoleSchema.safeParse(role);
    if (!parsed.success) {
      return { error: "Invalid role" };
    }

    if (userId === actor.id) {
      return { error: "You cannot change your own role." };
    }

    return applyAccessChange(async (tx) => {
      await assertCanManageUser(tx, actor, userId);
      await assertCanGive(tx, actor, parsed.data);
      await updateUserRoleService(userId, parsed.data, tx);
    });
  });
}

export async function deleteUser(userId: string): Promise<AdminActionResult> {
  return withActionPermission(["admin:users"], async (actor) => {
    if (userId === actor.id) {
      return { error: "You cannot remove yourself." };
    }

    return applyAccessChange(async (tx) => {
      await assertCanManageUser(tx, actor, userId);
      await deleteUserService(userId, tx);
    });
  });
}

export async function updateUserPassword(
  userId: string,
  formData: FormData
): Promise<AdminActionResult> {
  return withActionPermission(["admin:users"], async (actor) => {
    const parsed = adminUpdatePasswordSchema.safeParse({
      newPassword: formData.get("newPassword"),
    });

    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }

    const passwordHash = await argon2.hash(parsed.data.newPassword, {
      type: argon2.argon2id,
    });

    return applyAccessChange(async (tx) => {
      await assertCanManageUser(tx, actor, userId);
      await updateUserPasswordService(userId, passwordHash, tx);
      await endSessions(userId, actor.sessionId, tx);
    });
  });
}

export async function getAdminData(): Promise<{
  users: UserSummary[];
  roles: RoleSummary[];
  currentUser: { id: string; permissions: readonly string[] };
}> {
  return withActionPermission(["admin:users"], async (user) => {
    const [users, roles, permissions] = await Promise.all([
      getUsers(),
      getRolesWithCounts(),
      getPermissionsForRoleAsync(user.role),
    ]);
    return { users, roles, currentUser: { id: user.id, permissions } };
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
    revalidatePath("/dashboard/admin", "layout");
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

    const permissions =
      role.name === FULL_ACCESS_ROLE ? [...PERMISSIONS] : parsed.data.permissions;
    return applyAccessChange((tx) =>
      updateRoleInDb(tx, roleId, parsed.data.label, permissions)
    );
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
    revalidatePath("/dashboard/admin", "layout");
    return { success: true };
  });
}

export async function getRoles(): Promise<RoleSummary[]> {
  return withActionPermission(["admin:site"], () => getRolesWithCounts());
}
