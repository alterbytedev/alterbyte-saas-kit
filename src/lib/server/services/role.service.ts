import "server-only";

import { cache } from "react";
import { getRoleLevels, type Permission, type RoleLevels } from "@/lib/rbac";
import { prisma } from "@/lib/server/prisma";

/** What each role can do now. Read once per request. A database error is an error: never guess access. */
export const readRoleLevels = cache(
  async (): Promise<RoleLevels> =>
    // All: one row per permission at most.
    getRoleLevels(await prisma.roleAccess.findMany({ select: { permission: true, role: true } }))
);

/** Keeps only what differs from the code, so a better default later reaches everyone who did not choose. */
export async function saveRoleLevels(levels: RoleLevels): Promise<void> {
  const defaults = getRoleLevels();
  const data = Object.entries(levels)
    .filter(([permission, role]) => role !== defaults[permission as Permission])
    .map(([permission, role]) => ({ permission, role }));
  await prisma.$transaction([prisma.roleAccess.deleteMany(), prisma.roleAccess.createMany({ data })]);
}
