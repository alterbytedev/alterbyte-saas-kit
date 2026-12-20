import "server-only";

import { prisma } from "@/lib/server/prisma";

/** Every query names the workspace, so a guessed id never reaches someone else's row. */
export function listProjects(workspaceId: string) {
  return prisma.project.findMany({
    where: { workspaceId },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, createdAt: true },
  });
}

export type ProjectRow = Awaited<ReturnType<typeof listProjects>>[number];

export async function createProject(workspaceId: string, name: string): Promise<void> {
  await prisma.project.create({ data: { workspaceId, name } });
}

/** False when it does not exist or belongs to another workspace. */
export async function deleteProject(workspaceId: string, id: string): Promise<boolean> {
  const { count } = await prisma.project.deleteMany({ where: { id, workspaceId } });
  return count > 0;
}
