/**
 * Roles and permissions, safe to use in client code.
 *
 * Roles live in the database and admins can add more, so what a user may do is
 * only known on the server: `getPermissionsForRoleAsync` in `./role-cache`.
 * Guards are in `@/lib/server/auth`, `action-helpers` and `api-helpers`.
 */
export {
  PERMISSIONS,
  PERMISSION_GROUPS,
  PERMISSION_LABELS,
  type Permission,
  type PermissionGroup,
} from "./permissions";
export { FULL_ACCESS_ROLE, ROLES, ROLE_LABELS, ROLE_PERMISSIONS, type Role } from "./role-permissions";
export { canManage } from "./can-manage";
