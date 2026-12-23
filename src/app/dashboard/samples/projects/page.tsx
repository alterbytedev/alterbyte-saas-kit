import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { getPermissionsForRoleAsync } from "@/lib/rbac/role-cache";
import { requirePageAccess } from "@/lib/server/auth";
import { listMembers } from "@/lib/server/services/workspace.service";
import { getActiveWorkspace, getMyWorkspaces } from "@/lib/server/workspace";
import { AddProject } from "./ProjectActions";
import { ProjectTable } from "./ProjectTable";

export const metadata: Metadata = { title: "Projects" };

/** A complete feature: the list comes from the API, the changes from server actions. */
export default async function ProjectsPage() {
  const user = await requirePageAccess("/dashboard/samples/projects");
  const [workspace, permissions] = await Promise.all([
    getActiveWorkspace(user),
    getPermissionsForRoleAsync(user.role),
  ]);
  const company =
    workspace.kind === "personal"
      ? (await getMyWorkspaces(user.id)).find(({ kind }) => kind === "company")
      : undefined;
  const canEdit = permissions.includes("samples:projects-edit");
  const owners = canEdit
    ? (await listMembers(workspace.id)).map(({ id, name }) => ({ id, name }))
    : [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Projects"
        description={`Projects of ${workspace.name}. Switch the workspace in the top bar to see others.`}
        actions={canEdit && <AddProject owners={owners} />}
      />
      <ProjectTable
        canEdit={canEdit}
        owners={owners}
        elsewhere={company && { id: company.id, name: company.name }}
      />
    </div>
  );
}
