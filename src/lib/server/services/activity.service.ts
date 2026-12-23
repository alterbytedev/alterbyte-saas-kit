import "server-only";

import { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/server/prisma";
import { reportError } from "@/lib/server/report-error";
import { daysFromNow } from "@/lib/utils";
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
    const cutoff = daysFromNow(-ACTIVITY_RETENTION_DAYS);
    await prisma.activityLog.deleteMany({ where: { workspaceId: workspace.id, createdAt: { lt: cutoff } } });
  } catch (error) {
    await reportError(error, "activity-log");
  }
}

/** Where a page starts: the time and id of an entry, as `time_id`. Safe to give to the browser. */
export type ActivityCursor = string;

const CURSOR = /^(\d{4}-\d{2}-\d{2}T[\d:.]+Z)_([\w-]{1,40})$/;

const toCursor = (entry: { createdAt: Date; id: string }): ActivityCursor =>
  `${entry.createdAt.toISOString()}_${entry.id}`;

function parseCursor(cursor: string | undefined) {
  const match = cursor ? CURSOR.exec(cursor) : null;
  const createdAt = match ? new Date(match[1]) : null;
  return match && createdAt && !Number.isNaN(createdAt.getTime()) ? { createdAt, id: match[2] } : null;
}

const select = { id: true, actor: true, summary: true, createdAt: true } as const;
type Entry = { id: string; actor: string; summary: string; createdAt: Date };

/**
 * The rows next to a cursor. A row comparison `(createdAt, id) < (...)` is a
 * boundary the index can jump to, so it costs the same on page 1 and page 4000.
 * Prisma's `where` would make it an OR that scans from the start. Values are parameters.
 */
function nextTo(workspaceId: string, edge: { createdAt: Date; id: string }, direction: "older" | "newer") {
  const when = Prisma.sql`(${edge.createdAt.toISOString()}::timestamp(3), ${edge.id}::text)`;
  return direction === "older"
    ? Prisma.sql`SELECT id, actor, summary, "createdAt" FROM "ActivityLog"
        WHERE "workspaceId" = ${workspaceId} AND ("createdAt", id) < ${when}
        ORDER BY "createdAt" DESC, id DESC LIMIT ${ACTIVITY_PAGE_SIZE + 1}`
    : Prisma.sql`SELECT id, actor, summary, "createdAt" FROM "ActivityLog"
        WHERE "workspaceId" = ${workspaceId} AND ("createdAt", id) > ${when}
        ORDER BY "createdAt" ASC, id ASC LIMIT ${ACTIVITY_PAGE_SIZE + 1}`;
}

/**
 * Newest first, 25 at a time, with the position of the page as a cursor instead of
 * an offset and without a total. Every page costs the same however many entries
 * there are: it is read straight from the index. The workspace comes from the
 * server, never from the request. A cursor that makes no sense gives the first page.
 */
export async function listActivity(
  workspaceId: string,
  { before, after }: { before?: string; after?: string } = {}
) {
  const from = parseCursor(before);
  const to = parseCursor(after);
  const edge = from ?? to;
  const toNewer = Boolean(to && !from);
  // One more than a page tells whether there is another page, without counting.
  const rows: Entry[] = edge
    ? await prisma.$queryRaw<Entry[]>(nextTo(workspaceId, edge, toNewer ? "newer" : "older"))
    : await prisma.activityLog.findMany({
        where: { workspaceId },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: ACTIVITY_PAGE_SIZE + 1,
        select,
      });
  if (rows.length === 0 && edge) return listActivity(workspaceId);

  const more = rows.length > ACTIVITY_PAGE_SIZE;
  const page = rows.slice(0, ACTIVITY_PAGE_SIZE);
  const items = toNewer ? page.reverse() : page;
  return {
    items,
    // There is a page after this one when we came from the other side, or when a probe row exists.
    olderCursor: items.length > 0 && (toNewer ? true : more) ? toCursor(items[items.length - 1]) : undefined,
    newerCursor: items.length > 0 && (from ? true : to ? more : false) ? toCursor(items[0]) : undefined,
  };
}
