"use server";

import { revalidatePath } from "next/cache";
import { fieldError, parseForm, type ActionResult } from "@/lib/forms";
import { withActionPermission } from "@/lib/server/action-helpers";
import { getActiveWorkspace } from "@/lib/server/workspace";
import * as projects from "./project.service";
import { projectSchema } from "./schema";

const NOT_IN_WORKSPACE = "This person is not in the workspace";

export async function addProject(formData: FormData): Promise<ActionResult> {
  return withActionPermission(["samples:projects-edit"], async (user) => {
    const parsed = parseForm(projectSchema, formData);
    if (!parsed.success) return parsed;
    const workspace = await getActiveWorkspace(user);
    if ((await projects.createProject({ workspace, user }, parsed.data)) === "bad-owner") {
      return fieldError("ownerId", NOT_IN_WORKSPACE);
    }
    revalidatePath("/dashboard/samples/projects");
    return { success: true };
  });
}

/** Used with `bind(null, id)`. The id is not trusted: the workspace decides what can be changed. */
export async function updateProject(id: string, formData: FormData): Promise<ActionResult> {
  return withActionPermission(["samples:projects-edit"], async (user) => {
    const parsed = parseForm(projectSchema, formData);
    if (!parsed.success) return parsed;
    const workspace = await getActiveWorkspace(user);
    const result = await projects.updateProject({ workspace, user }, id, parsed.data);
    if (result === "not-found") return { error: "Project not found." };
    if (result === "bad-owner") return fieldError("ownerId", NOT_IN_WORKSPACE);
    revalidatePath("/dashboard/samples/projects", "layout");
    return { success: true };
  });
}

export async function removeProject(id: string): Promise<ActionResult> {
  return withActionPermission(["samples:projects-edit"], async (user) => {
    const workspace = await getActiveWorkspace(user);
    if (!(await projects.deleteProject({ workspace, user }, id))) return { error: "Project not found." };
    revalidatePath("/dashboard/samples/projects");
    return { success: true };
  });
}
