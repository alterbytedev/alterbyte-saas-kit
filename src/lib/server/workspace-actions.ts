"use server";

import { revalidatePath } from "next/cache";
import { fieldError, parseForm } from "@/lib/forms";
import { WORKSPACE_ROLE_LABELS, type ActiveWorkspace, type WorkspaceRole } from "@/lib/workspace-roles";
import { inviteSchema, memberRoleSchema, workspaceNameSchema } from "@/lib/validation/workspace";
import { withActionPermission, type ActionResult } from "./action-helpers";
import { requireVerifiedAuth, type AuthUser } from "./auth";
import { sendWorkspaceInviteEmail } from "./email";
import { logActivity } from "./services/activity.service";
import { notify, notifyAddress, notifyManagers, removeNotifications } from "./services/notification.service";
import { checkRateLimit } from "./rate-limit";
import * as workspaces from "./services/workspace.service";
import { getMyWorkspaces, requireCompany, setActiveWorkspace } from "./workspace";

const WORKSPACE_PAGE = "/dashboard/workspace";

/** The question is on every page. The id makes the notification easy to find again. */
const getInvitePage = (id: string) => `/dashboard?invite=${id}`;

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
  change: (workspace: ActiveWorkspace, user: AuthUser) => Promise<ActionResult>
): Promise<ActionResult> {
  return withActionPermission(["workspace:manage"], (user) =>
    run(async () => change(await requireCompany(user, role), user))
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
      const id = await workspaces.createCompany(user.id, parsed.data.name);
      await setActiveWorkspace(id);
      await logActivity({ workspace: { id, kind: "company" }, user }, "workspace.created", `created the workspace “${parsed.data.name}”`);
    })
  );
}

export async function renameCompany(formData: FormData): Promise<ActionResult> {
  return manage("admin", async (workspace, user) => {
    const parsed = parseForm(workspaceNameSchema, formData);
    if (!parsed.success) return parsed;
    await workspaces.renameWorkspace(workspace.id, parsed.data.name);
    await logActivity({ workspace, user }, "workspace.renamed", `renamed the workspace from “${workspace.name}” to “${parsed.data.name}”`);
  });
}

export async function deleteCompany(): Promise<ActionResult> {
  return manage("owner", (workspace) => workspaces.deleteCompany(workspace.id));
}

export async function inviteMember(formData: FormData): Promise<ActionResult> {
  return manage("admin", async (workspace, user) => {
    const parsed = parseForm(inviteSchema, formData);
    if (!parsed.success) return parsed;
    if (!(await checkRateLimit("workspace-invite", user.id)).allowed) {
      return { error: "Too many invitations. Try again in an hour." };
    }
    const { email, role } = parsed.data;
    let id: string;
    try {
      id = await workspaces.createInvite(workspace.id, email, role);
    } catch (error) {
      if (error instanceof workspaces.WorkspaceError) return fieldError("email", error.message);
      throw error;
    }
    await logActivity({ workspace, user }, "member.invited", `invited ${email.toLowerCase()} as ${WORKSPACE_ROLE_LABELS[role]}`);
    await sendWorkspaceInviteEmail(email, workspace.name, user.email);
    // Again for the same person replaces the first one.
    await removeNotifications(getInvitePage(id));
    await notifyAddress(email, {
      title: `You are invited to ${workspace.name}`,
      text: `By ${user.email}. Accept or decline it on any page of the dashboard.`,
      href: getInvitePage(id),
    });
  });
}

export async function withdrawInvite(id: string): Promise<ActionResult> {
  return manage("admin", async (workspace, user) => {
    const email = await workspaces.getInviteEmail(workspace.id, id);
    await workspaces.deleteInvite(workspace.id, id);
    if (email) await removeNotifications(getInvitePage(id));
    if (email) await logActivity({ workspace, user }, "member.invite-withdrawn", `withdrew the invitation of ${email}`);
  });
}

export async function changeMemberRole(userId: string, formData: FormData): Promise<ActionResult> {
  return manage("owner", async (workspace, user) => {
    const parsed = parseForm(memberRoleSchema, formData);
    if (!parsed.success) return parsed;
    const email = await workspaces.getMemberEmail(workspace.id, userId);
    await workspaces.changeMemberRole(workspace.id, userId, parsed.data.role);
    await logActivity({ workspace, user }, "member.role-changed", `made ${email ?? "a member"} ${WORKSPACE_ROLE_LABELS[parsed.data.role]}`);
    if (userId !== user.id) {
      await notify([userId], {
        title: `You are now ${WORKSPACE_ROLE_LABELS[parsed.data.role]} in ${workspace.name}`,
        text: `Changed by ${user.email}.`,
        href: WORKSPACE_PAGE,
        workspaceId: workspace.id,
      });
    }
  });
}

export async function removeMember(userId: string): Promise<ActionResult> {
  return manage("admin", async (workspace, user) => {
    const email = await workspaces.getMemberEmail(workspace.id, userId);
    await workspaces.removeMember(workspace.id, user.id, userId);
    await logActivity({ workspace, user }, "member.removed", `removed ${email ?? "a member"}`);
    // Without the workspace: the person is not in it any more, and still has to know.
    if (userId !== user.id) await notify([userId], { title: `You were removed from ${workspace.name}`, text: "Your personal workspace stays." });
  });
}

/** Anyone may leave or answer an invitation, whatever their role in the app allows. */
export async function leaveCompany(): Promise<ActionResult> {
  const user = await requireVerifiedAuth();
  return run(async () => {
    const workspace = await requireCompany(user, "member");
    await workspaces.removeMember(workspace.id, user.id, user.id);
    await logActivity({ workspace, user }, "member.left", "left the workspace");
    await notifyManagers(workspace.id, user.id, { title: `${user.email} left ${workspace.name}`, href: WORKSPACE_PAGE });
  });
}

export async function acceptInvite(id: string): Promise<ActionResult> {
  const user = await requireVerifiedAuth();
  return run(async () => {
    const workspaceId = await workspaces.acceptInvite(id, user);
    await removeNotifications(getInvitePage(id));
    await setActiveWorkspace(workspaceId);
    await logActivity({ workspace: { id: workspaceId, kind: "company" }, user }, "member.joined", "joined the workspace");
    const { name } = (await getMyWorkspaces(user.id)).find((workspace) => workspace.id === workspaceId) ?? { name: "your company" };
    await notifyManagers(workspaceId, user.id, { title: `${user.email} joined ${name}`, href: WORKSPACE_PAGE });
  });
}

export async function declineInvite(id: string): Promise<ActionResult> {
  const user = await requireVerifiedAuth();
  return run(async () => {
    if (await workspaces.declineInvite(id, user.email)) await removeNotifications(getInvitePage(id));
  });
}
