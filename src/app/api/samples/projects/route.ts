import { NextResponse } from "next/server";
import { parseBody, parseListQuery, withPermissionAndRateLimit } from "@/lib/server/api-helpers";
import { getActiveWorkspace } from "@/lib/server/workspace";
import {
  createProject,
  listProjectPage,
  PROJECT_SORT_FIELDS,
} from "@/app/dashboard/samples/projects/project.service";
import { PROJECT_STATUSES, projectSchema } from "@/app/dashboard/samples/projects/schema";

/** Projects of the workspace the person is working in. */
export const GET = withPermissionAndRateLimit(["samples:projects"], async (request, user) => {
  const params = request.nextUrl.searchParams;
  const workspace = await getActiveWorkspace(user);
  const { items, total } = await listProjectPage(workspace.id, {
    ...parseListQuery(params, PROJECT_SORT_FIELDS),
    status: PROJECT_STATUSES.find((status) => status === params.get("status")),
  });
  return NextResponse.json({ data: items, total });
});

export const POST = withPermissionAndRateLimit(["samples:projects-edit"], async (request, user) => {
  const parsed = parseBody(projectSchema, await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const workspace = await getActiveWorkspace(user);
  if ((await createProject({ workspace, user }, parsed.data)) === "bad-owner") {
    return NextResponse.json({ error: "The owner is not in the workspace" }, { status: 400 });
  }
  return NextResponse.json({ data: { ok: true } }, { status: 201 });
});
