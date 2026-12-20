import type { Metadata } from "next";
import { AdminRolesPanel } from "@/components/dashboard/AdminRolesPanel";
import { RoleMatrix } from "@/components/dashboard/RoleMatrix";
import { ContentSection } from "@/components/layout/ContentSection";
import { getRoles } from "@/lib/server/admin-actions";

export const metadata: Metadata = { title: "Roles" };

export default async function RolesPage() {
  const roles = await getRoles();

  return (
    <div className="space-y-6">
      <AdminRolesPanel roles={roles} />
      <ContentSection title="Compare permissions">
        <RoleMatrix roles={roles} />
      </ContentSection>
    </div>
  );
}
