import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { requirePageAccess } from "@/lib/server/auth";
import { getPermissions } from "@/lib/server/permissions";
import { listMembers } from "@/lib/server/services/tenant.service";
import { getActiveTenant } from "@/lib/server/tenant";
import { AddProject } from "./ProjectActions";
import { ProjectTable } from "./ProjectTable";

export const metadata: Metadata = { title: "Projects" };

/** A complete feature: the list comes from the API, the changes from server actions. */
export default async function ProjectsPage() {
  const user = await requirePageAccess("/dashboard/samples/projects");
  const [tenant, permissions] = await Promise.all([
    getActiveTenant(user),
    getPermissions(user),
  ]);
  const canEdit = permissions.includes("samples:projects-edit");
  const owners = canEdit
    ? (await listMembers(tenant.id)).map(({ id, name }) => ({ id, name }))
    : [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Projects"
        description={`Projects of ${tenant.name}. Everyone in the tenant sees the same list.`}
        actions={canEdit && <AddProject owners={owners} />}
      />
      <ProjectTable canEdit={canEdit} owners={owners} />
    </div>
  );
}
