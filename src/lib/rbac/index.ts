/**
 * RBAC (Role-Based Access Control) module — client-safe exports only.
 *
 * **Architecture Overview:**
 * This module implements a hybrid role system:
 * - **Permissions** are hardcoded and code-reviewed (API contract)
 * - **Built-in roles** are hardcoded with static fallback values
 * - **Custom roles** are database-driven, created/managed by admins with zero code changes
 * - **Runtime resolution** queries the database with a per-request cache for performance
 *
 * **Client vs Server:** This barrel exports only client-safe symbols (permissions, roles, sync checks).
 * Server-only imports are listed below to prevent them from leaking into the bundle.
 *
 * **When to use each:**
 *
 * Client-side (UI decisions):
 *   import { PERMISSIONS, roleHasPermission } from "@/lib/rbac"
 *   // Show/hide features based on current user's role
 *
 * Server-side (API guards):
 *   import { withPermissionAndRateLimit } from "@/lib/server/api-helpers"
 *   // Enforce permission checks on routes
 *
 *   import { getPermissionsForRoleAsync } from "@/lib/rbac/role-cache"
 *   // Load role permissions from database with caching
 *
 * **Scaling:**
 * Your RBAC system handles unlimited custom roles without code changes. See role-permissions.ts
 * and permissions.ts for detailed workflows.
 */

export {
  PERMISSIONS,
  PERMISSION_LABELS,
  type Permission,
} from "./permissions";
export {
  ROLES,
  ROLE_LABELS,
  ROLE_PERMISSIONS,
  type Role,
} from "./role-permissions";
export {
  getPermissionsForRole,
  roleHasAllPermissions,
  roleHasAnyPermission,
  roleHasPermission,
} from "./checks";

/**
 * Server-only symbols — DO NOT import these from client components or shared code.
 * They are marked "server-only" and will cause a bundle error if imported incorrectly.
 *
 * getPermissionsForRoleAsync: Load role permissions from database with per-request cache
 *   import { getPermissionsForRoleAsync } from "@/lib/rbac/role-cache"
 *
 * defineAbilityFor, AppAbility: CASL ability definitions for fine-grained authorization
 *   import { defineAbilityFor } from "@/lib/rbac/ability"
 */
