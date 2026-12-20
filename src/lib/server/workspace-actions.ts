"use server";

import { revalidatePath } from "next/cache";
import { fieldError, parseForm } from "@/lib/forms";
import type { WorkspaceRole } from "@/lib/workspace-roles";
import { inviteSchema, memberRoleSchema, workspaceNameSchema } from "@/lib/validation/workspace";
import { withActionPermission, type ActionResult } from "./action-helpers";
import { requireVerifiedAuth, type AuthUser } from "./auth";
import { sendWorkspaceInviteEmail } from "./email";
import { checkRateLimit } from "./rate-limit";
import * as workspaces from "./services/workspace.service";
import { getMyWorkspaces, requireCompany, setActiveWorkspace } from "./workspace";

/** A rule that forbids the change becomes the message to show. */
async function run(change: () => Promise<ActionResult>): Promise<ActionResult> {
  try {
    const result = await change();
    revalidatePath("/dashboard", "layout");
    return result ?? { success: true };
  } catch (error) {
    if (error instanceof workspaces.WorkspaceError) return { error: error.message };
    throw error;
  }
}

/**
 * A change to the active company workspace. The workspace never comes from the
 * browser as an argument, so it cannot be someone else's.
 */
function manage(
  role: WorkspaceRole,
  change: (workspaceId: string, user: AuthUser) => Promise<ActionResult>
): Promise<ActionResult> {
  return withActionPermission(["workspace:manage"], (user) =>
    run(async () => change((await requireCompany(user, role)).id, user))
  );
}

export async function switchWorkspace(id: string): Promise<ActionResult> {
  const user = await requireVerifiedAuth();
  return run(async () => {
    if (!(await getMyWorkspaces(user.id)).some((workspace) => workspace.id === id)) {
      return { error: "You are not in this workspace." };
    }
    await setActiveWorkspace(id);
  });
}

export async function createCompany(formData: FormData): Promise<ActionResult> {
  return withActionPermission(["workspace:manage"], (user) =>
    run(async () => {
      const parsed = parseForm(workspaceNameSchema, formData);
      if (!parsed.success) return parsed;
      await setActiveWorkspace(await workspaces.createCompany(user.id, parsed.data.name));
    })
  );
}

export async function renameCompany(formData: FormData): Promise<ActionResult> {
  return manage("admin", async (workspaceId) => {
    const parsed = parseForm(workspaceNameSchema, formData);
    if (!parsed.success) return parsed;
    await workspaces.renameWorkspace(workspaceId, parsed.data.name);
  });
}

export async function deleteCompany(): Promise<ActionResult> {
  return manage("owner", (workspaceId) => workspaces.deleteCompany(workspaceId));
}

export async function inviteMember(formData: FormData): Promise<ActionResult> {
  return manage("admin", async (workspaceId, user) => {
    const parsed = parseForm(inviteSchema, formData);
    if (!parsed.success) return parsed;
    if (!(await checkRateLimit("workspace-invite", user.id)).allowed) {
      return { error: "Too many invitations. Try again in an hour." };
    }
    const { email, role } = parsed.data;
    try {
      await workspaces.createInvite(workspaceId, email, role);
    } catch (error) {
      if (error instanceof workspaces.WorkspaceError) return fieldError("email", error.message);
      throw error;
    }
    const { name } = await requireCompany(user, "admin");
    await sendWorkspaceInviteEmail(email, name, user.email);
  });
}

export async function withdrawInvite(id: string): Promise<ActionResult> {
  return manage("admin", (workspaceId) => workspaces.deleteInvite(workspaceId, id));
}

export async function changeMemberRole(userId: string, formData: FormData): Promise<ActionResult> {
  return manage("owner", async (workspaceId) => {
    const parsed = parseForm(memberRoleSchema, formData);
    if (!parsed.success) return parsed;
    await workspaces.changeMemberRole(workspaceId, userId, parsed.data.role);
  });
}

export async function removeMember(userId: string): Promise<ActionResult> {
  return manage("admin", (workspaceId, user) => workspaces.removeMember(workspaceId, user.id, userId));
}

/** Anyone may leave or answer an invitation, whatever their role in the app allows. */
export async function leaveCompany(): Promise<ActionResult> {
  const user = await requireVerifiedAuth();
  return run(async () => {
    const { id } = await requireCompany(user, "member");
    await workspaces.removeMember(id, user.id, user.id);
  });
}

export async function acceptInvite(id: string): Promise<ActionResult> {
  const user = await requireVerifiedAuth();
  return run(async () => setActiveWorkspace(await workspaces.acceptInvite(id, user)));
}

export async function declineInvite(id: string): Promise<ActionResult> {
  const user = await requireVerifiedAuth();
  return run(() => workspaces.declineInvite(id, user.email));
}
