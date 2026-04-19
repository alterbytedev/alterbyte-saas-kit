import "server-only";

import { PERMISSIONS, PERMISSION_LABELS } from "@/lib/rbac/permissions";
import { prisma } from "./prisma";

export async function syncPermissions(): Promise<void> {
  try {
    await Promise.all(
      PERMISSIONS.map((key) =>
        prisma.permission.upsert({
          where: { key },
          update: { label: PERMISSION_LABELS[key] },
          create: { key, label: PERMISSION_LABELS[key] },
        })
      )
    );
  } catch (err) {
    console.error("[sync-permissions] failed:", err);
  }
}
