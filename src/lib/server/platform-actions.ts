"use server";

import type { UserSummary } from "@/lib/types";
import { sendResetLink, sendWelcomeLink } from "./account-links";
import { isEmailReady } from "./email";
import { isDuplicate } from "./prisma-errors";
import { notify } from "./services/notification.service";
import { checkRateLimit } from "./rate-limit";
import { saveSiteConfig } from "./site-config";
import { showRules, withActionPermission, type ActionResult } from "./action-helpers";
import * as tenancy from "./services/tenancy.service";
import * as users from "./services/user.service";
import { saveRoleLevels } from "./services/role.service";
import { getRoleLevels } from "@/lib/rbac";
import { fieldError, parseForm } from "@/lib/forms";
import { updateSiteConfigSchema } from "@/lib/validation/site-config";
import { roleLevelsSchema } from "@/lib/validation/role-levels";
import { addUserSchema } from "@/lib/validation/user";
import { revalidatePath } from "next/cache";

const NO_EMAIL = "This site cannot send email yet. Set SMTP_* first.";

export async function updateSiteConfig(formData: FormData): Promise<ActionResult> {
  return withActionPermission(["platform:site"], async () => {
    const parsed = parseForm(updateSiteConfigSchema, formData);
    if (!parsed.success) return parsed;

    await saveSiteConfig(parsed.data);

    revalidatePath("/dashboard/platform", "layout");
    revalidatePath("/login");
    revalidatePath("/signup");
    revalidatePath("/forgot-password");
    revalidatePath("/reset-password");
    revalidatePath("/");
    return { success: true };
  });
}

/** Its own action, because it changes more than a setting: who is in a tenant, and whether sign-up is open. */
export async function setMultiTenant(multiTenant: boolean): Promise<ActionResult> {
  return withActionPermission(["platform:site"], () =>
    showRules(async () => {
      await tenancy.setMultiTenant(multiTenant === true);
      revalidatePath("/", "layout");
    })
  );
}

/** The person gets a link to choose a password: nobody else ever knows it. */
export async function addUser(formData: FormData): Promise<ActionResult> {
  return withActionPermission(["platform:users"], async () => {
    const parsed = parseForm(addUserSchema, formData);
    if (!parsed.success) return parsed;
    if (!isEmailReady) return { error: NO_EMAIL };

    let user: UserSummary;
    try {
      user = await users.addUser(parsed.data.email);
    } catch (error) {
      if (isDuplicate(error)) return fieldError("email", "This email already has an account");
      throw error;
    }
    revalidatePath("/dashboard/platform", "layout");
    if (!(await sendWelcomeLink(user))) {
      return { error: "The user was added, but the email could not be sent. Look under Errors, then send a reset link." };
    }
    return { success: true };
  });
}

export async function setSuperAdmin(userId: string, superAdmin: boolean): Promise<ActionResult> {
  return withActionPermission(["platform:users"], async (actor) => {
    if (userId === actor.id) return { error: "You cannot change this for yourself." };

    return showRules(async () => {
      await users.setSuperAdmin(userId, superAdmin === true);
      revalidatePath("/dashboard/platform", "layout");
      await notify([userId], superAdmin
        ? { title: "You are now a super admin", text: "You can open the pages under Platform.", href: "/dashboard" }
        : { title: "You are no longer a super admin", text: "The pages under Platform are closed for you.", href: "/dashboard" });
    });
  });
}

export async function deleteUser(userId: string): Promise<ActionResult> {
  return withActionPermission(["platform:users"], async (actor) => {
    if (userId === actor.id) return { error: "You cannot remove yourself." };

    return showRules(async () => {
      await users.deleteUser(userId);
      revalidatePath("/dashboard/platform", "layout");
    });
  });
}

/**
 * Emails the person a link to choose a new password. A super admin never sets one:
 * whoever knows it could sign in as that person and read what is in their tenant.
 */
export async function sendPasswordReset(userId: string): Promise<ActionResult> {
  return withActionPermission(["platform:users"], async (actor) => {
    if (!isEmailReady) return { error: NO_EMAIL };
    if (!(await checkRateLimit("admin-reset", actor.id)).allowed) {
      return { error: "Too many reset links. Try again in an hour." };
    }
    const user = await users.findUser(userId);
    if (!user) return { error: "User not found" };
    if (!(await sendResetLink(user))) return { error: "The email could not be sent. Look under Errors." };
    return { success: true };
  });
}

/** What the roles in every tenant can do. Anything the form leaves out keeps its default. */
export async function updateRoleLevels(formData: FormData): Promise<ActionResult> {
  return withActionPermission(["platform:site"], async () => {
    const parsed = parseForm(roleLevelsSchema, formData);
    if (!parsed.success) return parsed;
    await saveRoleLevels(getRoleLevels(parsed.data.levels));
    revalidatePath("/dashboard", "layout");
    return { success: true };
  });
}
