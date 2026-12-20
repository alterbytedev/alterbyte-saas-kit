import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { getPermissionsForRoleAsync } from "@/lib/rbac/role-cache";
import { requirePageAccess } from "@/lib/server/auth";
import { getActiveWorkspace } from "@/lib/server/workspace";
import { AddProject, ProjectTable } from "./ProjectTable";
import { listProjects } from "./project.service";

export const metadata: Metadata = { title: "Projects" };

/** Real rows from the database that belong to the active workspace. */
export default async function ProjectsPage() {
  const user = await requirePageAccess("/dashboard/samples/projects");
  const [workspace, permissions] = await Promise.all([
    getActiveWorkspace(user),
    getPermissionsForRoleAsync(user.role),
  ]);
  const projects = await listProjects(workspace.id);
  const canEdit = permissions.includes("samples:projects-edit");

  return (
    <div className="space-y-4">
      <PageHeader
        title="Projects"
        description={`Projects of ${workspace.name}. Switch the workspace in the top bar to see others.`}
        actions={canEdit && <AddProject />}
      />
      <ProjectTable projects={projects} canEdit={canEdit} />
    </div>
  );
}
