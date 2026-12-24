import { hasTenantRole, TENANT_ROLES, type TenantRole } from "./roles";
import { ROLE_GROUPS, type Permission, type PermissionGroup } from "./permissions";

/**
 * The lowest role that has each permission. Higher roles have it too, so one
 * role per permission says it all. Without platform permissions: those have no role.
 */
export type RoleLevels = Readonly<Partial<Record<Permission, TenantRole>>>;

const higher = (a: TenantRole, b: TenantRole) => (hasTenantRole(a, b) ? a : b);

/**
 * The defaults in `src/config/nav.ts` with what super admins changed. Anything
 * unknown is left out, and an action is never open to someone who cannot open its page.
 */
export function getRoleLevels(changed: readonly { permission: string; role: string }[] = []): RoleLevels {
  const saved = new Map(changed.map(({ permission, role }) => [permission, role]));
  const read = (permission: Permission, from: TenantRole) =>
    TENANT_ROLES.find((role) => role === saved.get(permission)) ?? from;

  const levels: Partial<Record<Permission, TenantRole>> = {};
  for (const { permission, from, actions } of ROLE_GROUPS) {
    const page = read(permission, from);
    levels[permission] = page;
    for (const action of actions) levels[action.permission] = higher(read(action.permission, action.from), page);
  }
  return levels;
}

export function getRolePermissions(role: TenantRole, levels: RoleLevels): Permission[] {
  return (Object.entries(levels) as [Permission, TenantRole][])
    .filter(([, from]) => hasTenantRole(role, from))
    .map(([permission]) => permission);
}

/** Changes one permission, and moves its page or actions along where they would not fit any more. */
export function setRoleLevel(
  levels: RoleLevels,
  group: PermissionGroup,
  permission: Permission,
  from: TenantRole
): RoleLevels {
  const next = { ...levels, [permission]: from };
  if (permission === group.permission) {
    for (const action of group.actions) next[action.permission] = higher(next[action.permission] ?? from, from);
  } else if (!hasTenantRole(from, next[group.permission] ?? "admin")) {
    next[group.permission] = from;
  }
  return next;
}
