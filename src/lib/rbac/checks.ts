import type { Permission } from "./permissions";
import { ROLE_PERMISSIONS, type Role } from "./role-permissions";

const EMPTY: readonly Permission[] = [];

// Sync functions — backed by static map for unit tests and type-safe static contexts.
export function getPermissionsForRole(role: Role): readonly Permission[] {
  return ROLE_PERMISSIONS[role] ?? EMPTY;
}

export function roleHasPermission(role: Role, permission: Permission): boolean {
  return getPermissionsForRole(role).includes(permission);
}

export function roleHasAnyPermission(
  role: Role,
  permissions: readonly Permission[]
): boolean {
  const set = getPermissionsForRole(role);
  return permissions.some((p) => set.includes(p));
}

export function roleHasAllPermissions(
  role: Role,
  permissions: readonly Permission[]
): boolean {
  const set = getPermissionsForRole(role);
  return permissions.every((p) => set.includes(p));
}

