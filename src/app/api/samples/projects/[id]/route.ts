import { NextResponse } from "next/server";
import { parseBody, validateCuid, withPermissionAndRateLimit } from "@/lib/server/api-helpers";
import { getActiveTenant } from "@/lib/server/tenant";
import { deleteProject, updateProject } from "@/app/dashboard/samples/projects/project.service";
import { projectSchema } from "@/app/dashboard/samples/projects/schema";

type Context = { params: Promise<{ id: string }> };

const notFound = () => NextResponse.json({ error: "Project not found" }, { status: 404 });

/** Replaces all fields: what is left out, such as the due date, is cleared. */
export const PUT = withPermissionAndRateLimit(
  ["samples:projects-edit"],
  async (request, user, { params }: Context) => {
    const { id } = await params;
    const checked = validateCuid(id);
    if (!checked.valid) return NextResponse.json({ error: checked.error }, { status: 400 });
    const parsed = parseBody(projectSchema, await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: parsed.error }, { status: 400 });

    const tenant = await getActiveTenant(user);
    const result = await updateProject({ tenant, user }, id, parsed.data);
    if (result === "not-found") return notFound();
    if (result === "bad-owner") {
      return NextResponse.json({ error: "The owner is not in the tenant" }, { status: 400 });
    }
    return NextResponse.json({ data: { id } });
  }
);

export const DELETE = withPermissionAndRateLimit(
  ["samples:projects-edit"],
  async (_request, user, { params }: Context) => {
    const { id } = await params;
    const checked = validateCuid(id);
    if (!checked.valid) return NextResponse.json({ error: checked.error }, { status: 400 });

    const tenant = await getActiveTenant(user);
    return (await deleteProject({ tenant, user }, id)) ? NextResponse.json({ data: { id } }) : notFound();
  }
);
