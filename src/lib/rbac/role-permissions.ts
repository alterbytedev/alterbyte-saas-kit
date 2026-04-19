import type { Permission } from "./permissions";

/**
 * Built-in (system) roles — immutable roles that ship with the system.
 *
 * These four roles are created during database seeding with `isSystem: true` and cannot
 * be deleted. They provide a stable, type-safe foundation for role-based access control.
 *
 * **Architecture (Hybrid Model):**
 * - Built-in roles: hardcoded here for type safety and static analysis
 * - Custom roles: created by admins in the database (at /dashboard/admin → Roles tab)
 * - Permissions: always hardcoded (see permissions.ts for why)
 * - Runtime resolution: DB-driven via getPermissionsForRoleAsync() → uses static fallback
 *
 * **Adding a custom role (no code change required):**
 * 1. Go to /dashboard/admin → Roles tab
 * 2. Click "Create Role" → enter name (e.g., "testingRole")
 * 3. Select permissions to assign (e.g., "testing:edit")
 * 4. Users assigned to this role immediately gain those permissions
 *
 * **Extending built-in roles (requires code change + deploy):**
 * 1. Add the permission to PERMISSIONS in permissions.ts
 * 2. Update ROLE_PERMISSIONS below to assign it
 * 3. Deploy to production
 * 4. Built-in roles are now updated for all users
 *
 * Stored on the Prisma `User.role` column. Custom roles use string names from the DB.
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
 * Canonical role → permissions mapping for built-in roles.
 *
 * This is a **static reference** for:
 * - Type-checking at build time
 * - Unit tests that don't have database access
 * - Fallback if the DB is unreachable (should not happen in normal operation)
 *
 * **Runtime behavior:**
 * - getPermissionsForRoleAsync() queries the database first
 * - If the role is not found in the DB, it falls back to this static map
 * - Custom roles always come from the database (this map doesn't include them)
 *
 * **To update permissions for a built-in role:**
 * 1. Update this object
 * 2. Push to production
 * 3. All users with that role immediately see the new permissions
 * 4. No database migration needed (DB permissions are independent)
 */
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  admin: ["app:dashboard", "app:account", "admin:users", "admin:site"],
  manager: ["app:dashboard", "app:account", "admin:users"],
  standard: ["app:dashboard", "app:account"],
  viewer: ["app:dashboard"],
};

