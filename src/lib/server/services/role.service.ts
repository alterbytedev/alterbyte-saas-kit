import "server-only";

import type { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/server/prisma";
import type { RoleSummary } from "@/lib/types";

export async function getRolesWithCounts(): Promise<RoleSummary[]> {
  const roles = await prisma.role.findMany({
    orderBy: { name: "asc" },
    include: {
      permissions: { include: { permission: true } },
      _count: { select: { users: true } },
    },
  });

  return roles.map((r) => ({
    id: r.id,
    name: r.name,
    label: r.label,
    isSystem: r.isSystem,
    permissions: r.permissions.map((rp) => rp.permission.key),
    userCount: r._count.users,
  }));
}

export async function getRoleById(id: string) {
  return prisma.role.findUnique({ where: { id } });
}

export async function createRoleInDb(data: {
  name: string;
  label: string;
  permissionKeys: string[];
}): Promise<RoleSummary> {
  const perms = await prisma.permission.findMany({
    where: { key: { in: data.permissionKeys } },
  });

  const created = await prisma.role.create({
    data: {
      name: data.name,
      label: data.label,
      isSystem: false,
      permissions: {
        create: perms.map((p) => ({ permissionId: p.id })),
      },
    },
  });

  return {
    id: created.id,
    name: created.name,
    label: created.label,
    isSystem: false,
    permissions: data.permissionKeys,
    userCount: 0,
  };
}

/** Three queries that belong together: call it inside `changeAccess`. */
export async function updateRoleInDb(
  db: Prisma.TransactionClient,
  roleId: string,
  label: string,
  permissionKeys: string[]
): Promise<void> {
  const perms = await db.permission.findMany({ where: { key: { in: permissionKeys } } });
  await db.role.update({ where: { id: roleId }, data: { label } });
  await db.rolePermission.deleteMany({ where: { roleId } });
  await db.rolePermission.createMany({
    data: perms.map((p) => ({ roleId, permissionId: p.id })),
  });
}

export async function deleteRoleInDb(id: string): Promise<void> {
  await prisma.role.delete({ where: { id } });
}
