import "server-only";

import { getRolePermissions, PLATFORM_PERMISSIONS, type Permission } from "@/lib/rbac";
import { readRoleLevels } from "./services/role.service";
import { isMultiTenant } from "./site-config";
import { findTenant } from "./tenant";

/** What a super admin can open without being in a tenant. Neither page shows data of one. */
const SUPER_ADMIN: readonly Permission[] = [...PLATFORM_PERMISSIONS, "app:dashboard", "app:account"];

/**
 * Everything someone may do: what their role in the tenant allows, and the
 * platform pages for a super admin. Read fresh on every request, so a change
 * applies at once. Without a tenant there is no role, so nothing of it. With a
 * single tenant there are no tenants to manage, which also closes that page.
 * A super admin who is in a tenant can do everything there, whatever their role.
 */
export async function getPermissions(user: { id: string; superAdmin: boolean }): Promise<readonly Permission[]> {
  const [tenant, levels, multiTenant] = await Promise.all([findTenant(user.id), readRoleLevels(), isMultiTenant()]);
  return [
    ...new Set([
      ...(tenant ? getRolePermissions(user.superAdmin ? "admin" : tenant.role, levels) : []),
      ...(user.superAdmin ? SUPER_ADMIN : []),
    ]),
  ].filter((permission) => multiTenant || permission !== "platform:tenants");
}
