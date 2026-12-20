import { PERMISSIONS, type Permission } from "./permissions";

/**
 * Built-in roles. Admins can add others on the Roles page; those live in the
 * database only. `User.role` holds the name of either kind.
 */
export const ROLES = ["admin", "manager", "standard", "viewer"] as const;

export type Role = (typeof ROLES)[number];

/** Always has every permission, so nobody can lock everyone out of a page. */
export const FULL_ACCESS_ROLE: Role = "admin";

/** Human-readable labels for UI (dropdowns, tables). */
export const ROLE_LABELS: Record<Role, string> = {
  admin: "Administrator",
  manager: "Manager",
  standard: "Standard User",
  viewer: "Viewer (read-only)",
};

/**
 * What the built-in roles start with. A permission that is new in the code is
 * given to these roles once, on the next deploy. After that the Roles page
 * decides, and changes made there stay.
 */
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  admin: PERMISSIONS,
  manager: [
    "app:dashboard",
    "app:account",
    "workspace:read",
    "workspace:manage",
    "admin:users",
    // samples:start
    "samples:view",
    "samples:projects",
    "samples:projects-edit",
    // samples:end
  ],
  standard: [
    "app:dashboard",
    "app:account",
    "workspace:read",
    "workspace:manage",
    // samples:start
    "samples:view",
    "samples:projects",
    "samples:projects-edit",
    // samples:end
  ],
  viewer: [
    "app:dashboard",
    "workspace:read",
    // samples:start
    "samples:view",
    "samples:projects",
    // samples:end
  ],
};
