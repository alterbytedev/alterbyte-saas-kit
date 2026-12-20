import { PERMISSIONS, PERMISSION_LABELS } from "@/lib/rbac/permissions";
import { FULL_ACCESS_ROLE, ROLES, ROLE_LABELS, ROLE_PERMISSIONS } from "@/lib/rbac/role-permissions";
import { prisma } from "./prisma";

// Also used by prisma/seed.ts, which runs outside Next.js: no "server-only" here.

/**
 * Brings the database up to date with the permissions and built-in roles in the
 * code. Only adds: what admins changed on the Roles page stays as it is.
 */
export async function syncAccess(): Promise<void> {
  // All or nothing. A permission saved without its roles would never reach them.
  await prisma.$transaction(async (tx) => {
    const saved = new Map(
      (await tx.permission.findMany()).map(({ key, label }) => [key, label])
    );
    const added = PERMISSIONS.filter((key) => !saved.has(key));
    if (added.length > 0) {
      await tx.permission.createMany({
        data: added.map((key) => ({ key, label: PERMISSION_LABELS[key] })),
        skipDuplicates: true,
      });
    }
    for (const key of PERMISSIONS) {
      const label = PERMISSION_LABELS[key];
      if (saved.has(key) && saved.get(key) !== label) {
        await tx.permission.update({ where: { key }, data: { label } });
      }
    }

    const roles = new Map(
      (await tx.role.findMany({ where: { name: { in: [...ROLES] } } })).map((role) => [role.name, role])
    );
    for (const name of ROLES) {
      const existing = roles.get(name);
      const keys = ROLE_PERMISSIONS[name].filter(
        (key) => !existing || name === FULL_ACCESS_ROLE || added.includes(key)
      );
      const role =
        existing ??
        (await tx.role.create({ data: { name, label: ROLE_LABELS[name], isSystem: true } }));
      if (keys.length === 0) continue;

      const permissions = await tx.permission.findMany({ where: { key: { in: keys } } });
      await tx.rolePermission.createMany({
        data: permissions.map(({ id }) => ({ roleId: role.id, permissionId: id })),
        skipDuplicates: true,
      });
    }
  });
}
