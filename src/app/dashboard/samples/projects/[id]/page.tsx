import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Page } from "@/components/layout/Page";
import { DescriptionList } from "@/components/ui";
import { requirePageAccess } from "@/lib/server/auth";
import { getPermissions } from "@/lib/server/permissions";
import { listMembers } from "@/lib/server/services/tenant.service";
import { getActiveTenant } from "@/lib/server/tenant";
import { formatDate } from "@/lib/utils";
import { DeleteProject, EditProject } from "../ProjectActions";
import { ProjectStatusLabel } from "../ProjectTable";
import { getProject } from "../project.service";

export const metadata: Metadata = { title: "Project" };

/** The address is the same permission as the list: a page below it passes the same one. */
export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePageAccess("/dashboard/samples/projects");
  const { id } = await params;
  const [tenant, permissions] = await Promise.all([
    getActiveTenant(user),
    getPermissions(user),
  ]);
  const canEdit = permissions.includes("samples:projects-edit");
  const [project, members] = await Promise.all([
    getProject(tenant.id, id),
    canEdit ? listMembers(tenant.id) : [],
  ]);
  // A project of another tenant is not found, not forbidden: its existence stays private.
  if (!project) notFound();
  const owners = members.map(({ id: memberId, name }) => ({ id: memberId, name }));
  // What a client component may receive: dates as text.
  const item = {
    ...project,
    dueDate: project.dueDate?.toISOString() ?? null,
    createdAt: project.createdAt.toISOString(),
  };

  return (
    <Page
      title={project.name}
      backHref="/dashboard/samples/projects"
      description={`A project of ${tenant.name}`}
      actions={
        canEdit && (
          <>
            <EditProject project={item} owners={owners} />
            <DeleteProject project={item} redirectTo="/dashboard/samples/projects" />
          </>
        )
      }
    >
      <DescriptionList
        items={[
          { label: "Status", value: <ProjectStatusLabel status={project.status} /> },
          { label: "Owner", value: project.owner?.name ?? "None" },
          { label: "Due date", value: project.dueDate ? formatDate(project.dueDate) : "None" },
          { label: "Created", value: formatDate(project.createdAt) },
        ]}
      />
    </Page>
  );
}
