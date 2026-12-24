/**
 * Who may do what. Import from here; it is safe in client code.
 *
 *   permissions.ts  what exists, read from src/config/nav.ts
 *   roles.ts        the roles in a tenant, and who may act on whom
 *   role-levels.ts  which role has which permission
 *
 * What the signed-in person may do is only known on the server: `getPermissions`
 * in `@/lib/server/permissions`. Every guard asks it.
 */
export {
  isAllowed,
  PERMISSION_GROUPS,
  PERMISSIONS,
  PLATFORM_PERMISSIONS,
  ROLE_GROUPS,
  type Permission,
  type PermissionGroup,
} from "./permissions";
export { getRoleLevels, getRolePermissions, setRoleLevel, type RoleLevels } from "./role-levels";
export {
  getRank,
  getRolesBelow,
  hasTenantRole,
  isTenantAdmin,
  RANK_DESCRIPTIONS,
  RANKS,
  TENANT_ROLES,
  type Rank,
  type TenantRole,
} from "./roles";
