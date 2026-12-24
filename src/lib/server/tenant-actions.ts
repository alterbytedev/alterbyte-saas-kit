"use server";

import { revalidatePath } from "next/cache";
import { fieldError, parseForm } from "@/lib/forms";
import type { Permission, TenantRole } from "@/lib/rbac";
import type { ActiveTenant } from "@/lib/types";
import { inviteSchema, memberRoleSchema, tenantAdminSchema, tenantSchema, tenantNameSchema } from "@/lib/validation/tenant";
import { showRules, withActionPermission, type ActionResult } from "./action-helpers";
import { requireVerifiedAuth, type AuthUser } from "./auth";
import { sendTenantInviteEmail } from "./email";
import { logActivity } from "./services/activity.service";
import { notify, notifyAddress, notifyManagers, removeNotifications } from "./services/notification.service";
import { checkRateLimit } from "./rate-limit";
import { RuleError } from "./rules";
import { readTenantWords } from "./site-config";
import * as tenants from "./services/tenant.service";
import { getActiveTenant } from "./tenant";

const TENANT_PAGE = "/dashboard/tenant";

/** The question is on every page. The id makes the notification easy to find again. */
const getInvitePage = (id: string) => `/dashboard?invite=${id}`;

function run(change: () => Promise<ActionResult>): Promise<ActionResult> {
  return showRules(async () => {
    const result = await change();
    // Everything: the change can also decide between the dashboard and /welcome.
    revalidatePath("/", "layout");
    return result;
  });
}

type Change = (tenant: ActiveTenant, user: AuthUser) => Promise<ActionResult>;

/**
 * A change to the tenant of the person. Which one never comes from the
 * browser, so it cannot be someone else's.
 */
function manage(permission: Permission, change: Change): Promise<ActionResult> {
  return withActionPermission([permission], (user) =>
    run(async () => change(await getActiveTenant(user), user))
  );
}

/** The invitation is saved: tells the person, in the app and by email. */
async function announceInvite(id: string, tenant: { id: string; name: string }, user: AuthUser, email: string, role: TenantRole) {
  const { roles } = await readTenantWords();
  await logActivity({ tenant, user }, "member.invited", `invited ${email} as ${roles[role]}`);
  await sendTenantInviteEmail(email, tenant.name, user.email);
  // Again for the same person replaces the first one.
  await removeNotifications(getInvitePage(id));
  await notifyAddress(email, {
    title: `You are invited to ${tenant.name}`,
    text: `By ${user.email}. Accept or decline it on any page of the dashboard.`,
    href: getInvitePage(id),
  });
}

async function invite(tenant: Pick<ActiveTenant, "id" | "name">, user: AuthUser, email: string, role: TenantRole): Promise<ActionResult> {
  if (!(await checkRateLimit("tenant-invite", user.id)).allowed) {
    return { error: "Too many invitations. Try again in an hour." };
  }
  try {
    const id = await tenants.createInvite(tenant.id, user, email, role);
    await announceInvite(id, tenant, user, email, role);
  } catch (error) {
    if (error instanceof RuleError) return fieldError("email", error.message);
    throw error;
  }
}

/** Super admins only. Nobody else makes a tenant, and the super admin is not in it. */
export async function createTenant(formData: FormData): Promise<ActionResult> {
  return withActionPermission(["platform:tenants"], (user) =>
    run(async () => {
      const parsed = parseForm(tenantSchema, formData);
      if (!parsed.success) return parsed;
      const { name, email } = parsed.data;
      const { id, inviteId } = await tenants.createTenant(name, email);
      await logActivity({ tenant: { id }, user }, "tenant.created", `created the tenant “${name}”`);
      await announceInvite(inviteId, { id, name }, user, email, "admin");
    })
  );
}

/** For a tenant whose admin never answered, or is gone. The tenant sees it in its activity. */
export async function inviteTenantAdmin(tenantId: string, formData: FormData): Promise<ActionResult> {
  return withActionPermission(["platform:tenants"], (user) =>
    run(async () => {
      const parsed = parseForm(tenantAdminSchema, formData);
      if (!parsed.success) return parsed;
      const tenant = await tenants.findTenantById(tenantId);
      if (!tenant) return { error: "Tenant not found." };
      return invite(tenant, user, parsed.data.email, "admin");
    })
  );
}

export async function deleteTenant(tenantId: string): Promise<ActionResult> {
  return withActionPermission(["platform:tenants"], () => run(() => tenants.deleteTenant(tenantId)));
}

export async function renameTenant(formData: FormData): Promise<ActionResult> {
  return manage("tenant:manage", async (tenant, user) => {
    const parsed = parseForm(tenantNameSchema, formData);
    if (!parsed.success) return parsed;
    await tenants.renameTenant(tenant.id, parsed.data.name);
    await logActivity({ tenant, user }, "tenant.renamed", `changed the name from “${tenant.name}” to “${parsed.data.name}”`);
  });
}

export async function inviteMember(formData: FormData): Promise<ActionResult> {
  return manage("tenant:manage", async (tenant, user) => {
    const parsed = parseForm(inviteSchema, formData);
    if (!parsed.success) return parsed;
    return invite(tenant, user, parsed.data.email, parsed.data.role);
  });
}

export async function withdrawInvite(id: string): Promise<ActionResult> {
  return manage("tenant:manage", async (tenant, user) => {
    const email = await tenants.getInviteEmail(tenant.id, id);
    await tenants.deleteInvite(tenant.id, user, id);
    if (email) await removeNotifications(getInvitePage(id));
    if (email) await logActivity({ tenant, user }, "member.invite-withdrawn", `withdrew the invitation of ${email}`);
  });
}

async function changeRole(tenant: Pick<ActiveTenant, "id" | "name">, user: AuthUser, userId: string, formData: FormData): Promise<ActionResult> {
  const parsed = parseForm(memberRoleSchema, formData);
  if (!parsed.success) return parsed;
  await tenants.changeMemberRole(tenant.id, user, userId, parsed.data.role);
  const label = (await readTenantWords()).roles[parsed.data.role];
  const email = await tenants.getMemberEmail(tenant.id, userId);
  await logActivity({ tenant, user }, "member.role-changed", `made ${email ?? "a member"} ${label}`);
  await notify([userId], {
    title: `You are now ${label} in ${tenant.name}`,
    text: `Changed by ${user.email}.`,
    href: TENANT_PAGE,
    tenantId: tenant.id,
  });
}

/** Someone below in the own tenant. */
export async function changeMemberRole(userId: string, formData: FormData): Promise<ActionResult> {
  return manage("tenant:manage", (tenant, user) => changeRole(tenant, user, userId, formData));
}

/** Anyone, in the tenant they are in. For super admins, who also choose the admins. */
export async function changeUserRole(userId: string, formData: FormData): Promise<ActionResult> {
  return withActionPermission(["platform:users"], (user) =>
    run(async () => {
      const tenant = await tenants.readTenantOf(userId);
      if (!tenant) return { error: "This person was not added yet. Invite them first." };
      return changeRole(tenant, user, userId, formData);
    })
  );
}

export async function removeMember(userId: string): Promise<ActionResult> {
  return manage("tenant:manage", async (tenant, user) => {
    const email = await tenants.getMemberEmail(tenant.id, userId);
    await tenants.removeMember(tenant.id, user, userId);
    await logActivity({ tenant, user }, "member.removed", `removed ${email ?? "a member"}`);
    // Without the tenant: the person is not in it any more, and still has to know.
    if (userId !== user.id) await notify([userId], { title: `You were removed from ${tenant.name}`, text: "Your account stays." });
  });
}

/** Anyone may leave or answer an invitation, whatever their role allows. */
export async function leaveTenant(): Promise<ActionResult> {
  const user = await requireVerifiedAuth();
  return run(async () => {
    const tenant = await getActiveTenant(user);
    await tenants.removeMember(tenant.id, user, user.id);
    await logActivity({ tenant, user }, "member.left", "left");
    await notifyManagers(tenant.id, user.id, { title: `${user.email} left ${tenant.name}`, href: TENANT_PAGE });
  });
}

export async function acceptInvite(id: string): Promise<ActionResult> {
  const user = await requireVerifiedAuth();
  return run(async () => {
    const tenant = await tenants.acceptInvite(id, user);
    await removeNotifications(getInvitePage(id));
    await logActivity({ tenant, user }, "member.joined", "joined");
    await notifyManagers(tenant.id, user.id, { title: `${user.email} joined ${tenant.name}`, href: TENANT_PAGE });
  });
}

export async function declineInvite(id: string): Promise<ActionResult> {
  const user = await requireVerifiedAuth();
  return run(async () => {
    if (await tenants.declineInvite(id, user.email)) await removeNotifications(getInvitePage(id));
  });
}
