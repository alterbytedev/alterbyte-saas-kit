import "server-only";

import type { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/server/prisma";
import { logActivity, type ActivityContext } from "@/lib/server/services/activity.service";
import type { ProjectInput, ProjectStatus } from "./schema";

/** Every query names the workspace, so a guessed id never reaches someone else's row. */
const select = {
  id: true,
  name: true,
  status: true,
  dueDate: true,
  createdAt: true,
  owner: { select: { id: true, name: true } },
} satisfies Prisma.ProjectSelect;

type StoredProject = Prisma.ProjectGetPayload<{ select: typeof select }>;
export type ProjectRow = Omit<StoredProject, "status"> & { status: ProjectStatus };

/** The column is plain text; the schema is what keeps it to the known values. */
const typed = (row: StoredProject): ProjectRow => ({ ...row, status: row.status as ProjectStatus });

/** Fields the list may be sorted by. The first is the default. */
export const PROJECT_SORT_FIELDS = ["createdAt", "name", "dueDate", "status"] as const;
export type ProjectSortField = (typeof PROJECT_SORT_FIELDS)[number];

export interface ProjectQuery {
  skip: number;
  take: number;
  sort: ProjectSortField;
  order: "asc" | "desc";
  search?: string;
  status?: ProjectStatus;
}

export async function listProjectPage(workspaceId: string, query: ProjectQuery) {
  const where: Prisma.ProjectWhereInput = {
    workspaceId,
    ...(query.search && { name: { contains: query.search, mode: "insensitive" } }),
    ...(query.status && { status: query.status }),
  };
  const orderBy: Prisma.ProjectOrderByWithRelationInput[] = [
    query.sort === "dueDate"
      ? { dueDate: { sort: query.order, nulls: "last" } }
      : { [query.sort]: query.order },
    { id: "asc" }, // Rows with the same value keep their place from page to page.
  ];
  const [items, total] = await Promise.all([
    prisma.project.findMany({ where, orderBy, skip: query.skip, take: query.take, select }),
    prisma.project.count({ where }),
  ]);
  return { items: items.map(typed), total };
}

export async function getProject(workspaceId: string, id: string): Promise<ProjectRow | null> {
  const row = await prisma.project.findFirst({ where: { id, workspaceId }, select });
  return row && typed(row);
}

function isMember(workspaceId: string, userId: string) {
  return prisma.workspaceMember
    .findUnique({ where: { workspaceId_userId: { workspaceId, userId } }, select: { id: true } })
    .then(Boolean);
}

function toData({ ownerId, dueDate, ...rest }: ProjectInput) {
  return { ...rest, dueDate: dueDate ?? null, ownerId: ownerId || null };
}

export type WriteResult = "ok" | "bad-owner" | "not-found";

/** The writes take who does it, so the form and the API are both written in the activity log. */
export async function createProject(ctx: ActivityContext, input: ProjectInput): Promise<WriteResult> {
  const workspaceId = ctx.workspace.id;
  if (input.ownerId && !(await isMember(workspaceId, input.ownerId))) return "bad-owner";
  await prisma.project.create({ data: { ...toData(input), workspaceId } });
  await logActivity(ctx, "project.created", `added the project “${input.name}”`);
  return "ok";
}

export async function updateProject(
  ctx: ActivityContext,
  id: string,
  input: ProjectInput
): Promise<WriteResult> {
  const workspaceId = ctx.workspace.id;
  const current = await prisma.project.findFirst({ where: { id, workspaceId }, select: { ownerId: true } });
  if (!current) return "not-found";
  // Someone who left stays owner until the project is given to another person.
  const unchanged = input.ownerId === current.ownerId;
  if (input.ownerId && !unchanged && !(await isMember(workspaceId, input.ownerId))) return "bad-owner";
  const { count } = await prisma.project.updateMany({ where: { id, workspaceId }, data: toData(input) });
  if (count === 0) return "not-found";
  await logActivity(ctx, "project.updated", `changed the project “${input.name}”`);
  return "ok";
}

/** False when it does not exist or belongs to another workspace. */
export async function deleteProject(ctx: ActivityContext, id: string): Promise<boolean> {
  const workspaceId = ctx.workspace.id;
  const project = await prisma.project.findFirst({ where: { id, workspaceId }, select: { name: true } });
  const { count } = await prisma.project.deleteMany({ where: { id, workspaceId } });
  if (count > 0) await logActivity(ctx, "project.deleted", `deleted the project “${project?.name ?? "unknown"}”`);
  return count > 0;
}
