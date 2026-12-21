import "server-only";

import { prisma } from "@/lib/server/prisma";
import { reportError } from "@/lib/server/report-error";
import type { ActiveWorkspace } from "@/lib/workspace-roles";

/** Entries older than this are deleted when the workspace logs something new. */
export const ACTIVITY_RETENTION_DAYS = 90;
export const ACTIVITY_PAGE_SIZE = 25;
const MAX_SUMMARY = 200;

/** Who does something, and where. Services that write data take this instead of a bare workspace id. */
export interface ActivityContext {
  workspace: Pick<ActiveWorkspace, "id" | "kind">;
  user: { id: string; email: string };
}

/**
 * Writes down that someone changed something in a company workspace. A personal
 * workspace has one person, so nothing is kept for it.
 *
 * Call it after the change worked. `action` is "area.verb" (`member.removed`),
 * `summary` the sentence after the person (`removed ana@example.com`). A failure
 * to write is reported and never stops the change itself.
 */
export async function logActivity(
  { workspace, user }: ActivityContext,
  action: string,
  summary: string
): Promise<void> {
  if (workspace.kind !== "company") return;
  try {
    await prisma.activityLog.create({
      data: {
        workspaceId: workspace.id,
        actor: user.email,
        actorId: user.id,
        action,
        summary: summary.slice(0, MAX_SUMMARY),
      },
    });
    const cutoff = new Date(Date.now() - ACTIVITY_RETENTION_DAYS * 24 * 60 * 60 * 1000);
    await prisma.activityLog.deleteMany({ where: { workspaceId: workspace.id, createdAt: { lt: cutoff } } });
  } catch (error) {
    await reportError(error, "activity-log");
  }
}

/** Newest first. The workspace comes from the server, never from the request. A page past the end gives the last. */
export async function listActivity(workspaceId: string, requestedPage: number) {
  const total = await prisma.activityLog.count({ where: { workspaceId } });
  const pageCount = Math.max(1, Math.ceil(total / ACTIVITY_PAGE_SIZE));
  const page = Math.min(Math.max(1, requestedPage), pageCount);
  const items = await prisma.activityLog.findMany({
    where: { workspaceId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * ACTIVITY_PAGE_SIZE,
    take: ACTIVITY_PAGE_SIZE,
    select: { id: true, actor: true, summary: true, createdAt: true },
  });
  return { items, total, page, pageCount };
}
