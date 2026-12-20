"use server";

import { revalidatePath } from "next/cache";
import { parseForm } from "@/lib/forms";
import { withActionPermission, type ActionResult } from "@/lib/server/action-helpers";
import { getActiveWorkspace } from "@/lib/server/workspace";
import * as projects from "./project.service";
import { projectSchema } from "./schema";

export async function addProject(formData: FormData): Promise<ActionResult> {
  return withActionPermission(["samples:projects-edit"], async (user) => {
    const parsed = parseForm(projectSchema, formData);
    if (!parsed.success) return parsed;
    const workspace = await getActiveWorkspace(user);
    await projects.createProject(workspace.id, parsed.data.name);
    revalidatePath("/dashboard/samples/projects");
    return { success: true };
  });
}

export async function removeProject(id: string): Promise<ActionResult> {
  return withActionPermission(["samples:projects-edit"], async (user) => {
    const workspace = await getActiveWorkspace(user);
    if (!(await projects.deleteProject(workspace.id, id))) return { error: "Project not found." };
    revalidatePath("/dashboard/samples/projects");
    return { success: true };
  });
}
