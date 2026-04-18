import "server-only";

import { cache } from "react";
import { prisma } from "@/lib/server/prisma";
import type { Permission } from "./permissions";
import { ROLE_PERMISSIONS, type Role } from "./role-permissions";

const EMPTY: readonly Permission[] = [];

async function loadRolePermissionsFromDb(
  roleName: string
): Promise<readonly Permission[]> {
  const role = await prisma.role.findUnique({
    where: { name: roleName },
    include: { permissions: { include: { permission: true } } },
  });
  if (!role) return [];
  return role.permissions.map((rp) => rp.permission.key) as Permission[];
}

/** Per-request memoized DB loader — deduplicates within a single server render. */
export const getCachedRolePermissions = cache(loadRolePermissionsFromDb);

/** DB-backed permission lookup with static map fallback. Use in server guards only. */
export async function getPermissionsForRoleAsync(
  role: string
): Promise<readonly Permission[]> {
  try {
    const perms = await getCachedRolePermissions(role);
    if (perms.length > 0) return perms;
  } catch {
    // fall through to static map
  }
  return ROLE_PERMISSIONS[role as Role] ?? EMPTY;
}
