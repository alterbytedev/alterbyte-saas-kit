import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { DescriptionList } from "@/components/ui";
import { getPermissionsForRoleAsync } from "@/lib/rbac/role-cache";
import { requirePageAccess } from "@/lib/server/auth";
import { listMembers } from "@/lib/server/services/workspace.service";
import { getActiveWorkspace } from "@/lib/server/workspace";
import { formatDate } from "@/lib/utils";
import { DeleteProject, EditProject } from "../ProjectActions";
import { ProjectStatusLabel } from "../ProjectTable";
import { getProject } from "../project.service";

export const metadata: Metadata = { title: "Project" };

/** The address is the same permission as the list: a page below it passes the same one. */
export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePageAccess("/dashboard/samples/projects");
  const { id } = await params;
  const [workspace, permissions] = await Promise.all([
    getActiveWorkspace(user),
    getPermissionsForRoleAsync(user.role),
  ]);
  // A project of another workspace is not found, not forbidden: its existence stays private.
  const project = await getProject(workspace.id, id);
  if (!project) notFound();

  const canEdit = permissions.includes("samples:projects-edit");
  const owners = canEdit
    ? (await listMembers(workspace.id)).map(({ id: memberId, name }) => ({ id: memberId, name }))
    : [];
  // What a client component may receive: dates as text.
  const item = {
    ...project,
    dueDate: project.dueDate?.toISOString() ?? null,
    createdAt: project.createdAt.toISOString(),
  };

  return (
    <div className="max-w-3xl space-y-4">
      <PageHeader
        title={project.name}
        backHref="/dashboard/samples/projects"
        description={`A project of ${workspace.name}`}
        actions={
          canEdit && (
            <>
              <EditProject project={item} owners={owners} />
              <DeleteProject project={item} redirectTo="/dashboard/samples/projects" />
            </>
          )
        }
      />
      <DescriptionList
        items={[
          { label: "Status", value: <ProjectStatusLabel status={project.status} /> },
          { label: "Owner", value: project.owner?.name ?? "None" },
          { label: "Due date", value: project.dueDate ? formatDate(project.dueDate) : "None" },
          { label: "Created", value: formatDate(project.createdAt) },
        ]}
      />
    </div>
  );
}
