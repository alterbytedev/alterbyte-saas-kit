import type { Metadata } from "next";
import { Page } from "@/components/layout/Page";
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
    <Page
      width="full"
      title="Projects"
      description={`Projects of ${tenant.name}. Everyone there sees the same list.`}
      actions={canEdit && <AddProject owners={owners} />}
    >
      <ProjectTable canEdit={canEdit} owners={owners} />
    </Page>
  );
}
