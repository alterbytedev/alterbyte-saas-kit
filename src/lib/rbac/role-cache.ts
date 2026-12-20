import "server-only";

import { cache } from "react";
import { prisma } from "@/lib/server/prisma";
import type { Permission } from "./permissions";

/**
 * What a role allows, read once per request. A role that is unknown or empty
 * allows nothing, and a database error is an error: never guess access.
 */
export const getPermissionsForRoleAsync = cache(
  async (roleName: string): Promise<readonly Permission[]> => {
    const role = await prisma.role.findUnique({
      where: { name: roleName },
      include: { permissions: { include: { permission: true } } },
    });
    return (role?.permissions ?? []).map((entry) => entry.permission.key as Permission);
  }
);
