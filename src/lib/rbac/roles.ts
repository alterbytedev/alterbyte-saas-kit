/** Roles in a tenant, from most to least. A higher role can always do what a lower one can. */
export const TENANT_ROLES = ["admin", "operator", "viewer"] as const;

export type TenantRole = (typeof TENANT_ROLES)[number];

export const TENANT_ROLE_LABELS: Record<TenantRole, string> = {
  admin: "Tenant admin",
  operator: "Operator",
  viewer: "Viewer",
};

/** What each role is meant for. The Roles page decides the details. */
export const TENANT_ROLE_DESCRIPTIONS: Record<TenantRole, string> = {
  admin: "Manages the tenant: its people, their roles and its name. Can do everything in it.",
  operator: "Works with the data: adds, changes and deletes.",
  viewer: "Looks at the data and changes nothing.",
};

/** Has everything in a tenant, and is the only one who decides about roles. No setting changes that. */
export const isTenantAdmin = (role: TenantRole) => role === "admin";

/** Whether a role is the needed one or above it. */
export function hasTenantRole(role: TenantRole, needed: TenantRole): boolean {
  return TENANT_ROLES.indexOf(role) <= TENANT_ROLES.indexOf(needed);
}

/** Tenant admins may remove everyone, others only people below them. */
export function canRemoveMember(actor: TenantRole, target: TenantRole): boolean {
  return isTenantAdmin(actor) || (actor !== target && hasTenantRole(actor, target));
}

/** Roles that someone may invite with: up to their own. */
export function getInviteRoles(actor: TenantRole): TenantRole[] {
  return TENANT_ROLES.filter((role) => hasTenantRole(actor, role));
}
