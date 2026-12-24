/** Roles in a tenant, from most to least. A higher role can always do what a lower one can. */
export const TENANT_ROLES = ["admin", "operator", "viewer"] as const;

export type TenantRole = (typeof TENANT_ROLES)[number];

/**
 * The whole order, with super admins on top. They run the platform, so this is
 * no role that someone in a tenant can give. Everyone manages only who is below them.
 */
export const RANKS = ["super-admin", ...TENANT_ROLES] as const;

export type Rank = (typeof RANKS)[number];

/** What each one is meant for. The Roles page decides the details. The names are in `tenant-words.ts`. */
export const RANK_DESCRIPTIONS: Record<Rank, string> = {
  "super-admin": "Runs the platform and chooses who is admin. Sees data only where they are a member.",
  admin: "Adds and manages operators and viewers. Can do everything with the data.",
  operator: "Works with the data: adds, changes and deletes.",
  viewer: "Looks at the data and changes nothing.",
};

/** Has everything in a tenant. No setting changes that. */
export const isTenantAdmin = (role: TenantRole) => role === "admin";

/** Whether a role is the needed one or above it. */
export function hasTenantRole(role: TenantRole, needed: TenantRole): boolean {
  return TENANT_ROLES.indexOf(role) <= TENANT_ROLES.indexOf(needed);
}

export const getRank = (person: { superAdmin: boolean; role: TenantRole }): Rank =>
  person.superAdmin ? "super-admin" : person.role;

/**
 * The roles someone may give, and whose people they may change or remove. The one
 * rule for who manages whom: an admin cannot make or remove another admin.
 */
export function getRolesBelow(rank: Rank): TenantRole[] {
  return TENANT_ROLES.filter((role) => RANKS.indexOf(role) > RANKS.indexOf(rank));
}
