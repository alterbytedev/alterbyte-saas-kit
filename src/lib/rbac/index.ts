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
// getPermissionsForRoleAsync is server-only — import from "@/lib/rbac/role-cache"
// defineAbilityFor and AppAbility are server-only — import directly from "@/lib/rbac/ability"
