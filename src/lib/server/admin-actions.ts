"use server";

import type { RoleSummary, UserSummary } from "@/lib/types";
import { sendResetLink, sendVerificationLink } from "./account-links";
import { isEmailReady, sendInBackground } from "./email";
import { prisma } from "./prisma";
import { checkRateLimit } from "./rate-limit";
import { withActionPermission, type ActionResult } from "./action-helpers";
import {
  getUsers,
  addUser as addUserService,
  updateUserRole as updateUserRoleService,
  deleteUser as deleteUserService,
} from "./services/user.service";
import {
  getRolesWithCounts,
  getRoleById,
  createRoleInDb,
  updateRoleInDb,
  deleteRoleInDb,
} from "./services/role.service";
import { AccessError, assertCanGive, assertCanManageUser, changeAccess } from "./services/access.service";
import { leaveAllWorkspaces, WorkspaceError } from "./services/workspace.service";
import { FULL_ACCESS_ROLE, PERMISSIONS } from "@/lib/rbac";
import { getPermissionsForRoleAsync } from "@/lib/rbac/role-cache";
import { fieldError, parseForm } from "@/lib/forms";
import { updateSiteConfigSchema } from "@/lib/validation/site-config";
import { createRoleSchema, updateRoleSchema } from "@/lib/validation/role";
import { addUserSchema, updateUserRoleSchema } from "@/lib/validation/user";
import * as argon2 from "argon2";
import { revalidatePath } from "next/cache";

/** Runs a change to users or roles. A rule that forbids it becomes the message to show. */
async function applyAccessChange(
  change: Parameters<typeof changeAccess>[0]
): Promise<{ success: true; data?: unknown } | { error: string }> {
  try {
    const data = await changeAccess(change);
    revalidatePath("/dashboard/admin", "layout");
    return data === undefined ? { success: true } : { success: true, data };
  } catch (error) {
    if (error instanceof AccessError || error instanceof WorkspaceError) return { error: error.message };
    throw error;
  }
}

export async function updateSiteConfig(formData: FormData): Promise<ActionResult> {
  return withActionPermission(["admin:site"], async () => {
    const parsed = parseForm(updateSiteConfigSchema, formData);
    if (!parsed.success) return parsed;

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

export async function addUser(formData: FormData): Promise<ActionResult> {
  return withActionPermission(["admin:users"], async (actor) => {
    const parsed = parseForm(addUserSchema, formData);
    if (!parsed.success) return parsed;

    const { email, password, role } = parsed.data;

    const existing = await prisma.user.findUnique({
      where: { email },
    });

    if (existing) {
      return fieldError("email", "This email already has an account");
    }

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
    });

    const result = await applyAccessChange(async (tx) => {
      await assertCanGive(tx, actor, role);
      return addUserService({ email, role, passwordHash }, tx);
    });
    if ("success" in result) sendInBackground(sendVerificationLink(result.data as UserSummary));
    return result;
  });
}

export async function updateUserRole(
  userId: string,
  formData: FormData
): Promise<ActionResult> {
  return withActionPermission(["admin:users"], async (actor) => {
    const parsed = parseForm(updateUserRoleSchema, formData);
    if (!parsed.success) return parsed;

    if (userId === actor.id) {
      return { error: "You cannot change your own role." };
    }

    return applyAccessChange(async (tx) => {
      await assertCanManageUser(tx, actor, userId);
      await assertCanGive(tx, actor, parsed.data.role);
      await updateUserRoleService(userId, parsed.data.role, tx);
    });
  });
}

export async function deleteUser(userId: string): Promise<ActionResult> {
  return withActionPermission(["admin:users"], async (actor) => {
    if (userId === actor.id) {
      return { error: "You cannot remove yourself." };
    }

    return applyAccessChange(async (tx) => {
      await assertCanManageUser(tx, actor, userId);
      await leaveAllWorkspaces(tx, userId);
      await deleteUserService(userId, tx);
    });
  });
}

/**
 * Emails the person a link to choose a new password. An admin never sets one:
 * whoever knows it could sign in as that person and read their workspaces.
 */
export async function sendPasswordReset(userId: string): Promise<ActionResult> {
  return withActionPermission(["admin:users"], async (actor) => {
    try {
      await assertCanManageUser(prisma, actor, userId);
    } catch (error) {
      if (error instanceof AccessError) return { error: error.message };
      throw error;
    }
    if (!isEmailReady) return { error: "This site cannot send email yet. Set SMTP_* first." };
    if (!(await checkRateLimit("admin-reset", actor.id)).allowed) {
      return { error: "Too many reset links. Try again in an hour." };
    }
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true } });
    if (!user) return { error: "User not found" };
    if (!(await sendResetLink(user))) return { error: "The email could not be sent. Look under Errors." };
    return { success: true };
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

export async function createRole(formData: FormData): Promise<ActionResult> {
  return withActionPermission(["admin:site"], async () => {
    const parsed = parseForm(createRoleSchema, formData);
    if (!parsed.success) return parsed;

    const existing = await prisma.role.findUnique({ where: { name: parsed.data.name } });
    if (existing) {
      return fieldError("name", "A role with this key already exists");
    }

    const newRole = await createRoleInDb({ name: parsed.data.name, label: parsed.data.label, permissionKeys: parsed.data.permissions });
    revalidatePath("/dashboard/admin", "layout");
    return { success: true, data: newRole };
  });
}

export async function updateRole(
  roleId: string,
  formData: FormData
): Promise<ActionResult> {
  return withActionPermission(["admin:site"], async () => {
    const parsed = parseForm(updateRoleSchema, formData);
    if (!parsed.success) return parsed;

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

export async function deleteRole(roleId: string): Promise<ActionResult> {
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
