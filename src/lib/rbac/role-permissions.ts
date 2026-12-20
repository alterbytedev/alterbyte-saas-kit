import type { Permission } from "./permissions";

/**
 * Built-in roles. Admins can add others on the Roles page; those live in the
 * database only. `User.role` holds the name of either kind.
 */
export const ROLES = ["admin", "manager", "standard", "viewer"] as const;

export type Role = (typeof ROLES)[number];

/** Human-readable labels for UI (dropdowns, tables). */
export const ROLE_LABELS: Record<Role, string> = {
  admin: "Administrator",
  manager: "Manager",
  standard: "Standard User",
  viewer: "Viewer (read-only)",
};

/**
 * Permissions of the built-in roles, for types, tests and roles that are missing
 * in the database. The database wins, so change `SEED_ROLES` in `prisma/seed.ts` too.
 */
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  admin: ["app:dashboard", "app:account", "admin:users", "admin:site"],
  manager: ["app:dashboard", "app:account", "admin:users"],
  standard: ["app:dashboard", "app:account"],
  viewer: ["app:dashboard"],
};

