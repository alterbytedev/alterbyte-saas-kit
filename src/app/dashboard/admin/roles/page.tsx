import type { Metadata } from "next";
import { AdminRolesPanel } from "@/components/dashboard/AdminRolesPanel";
import { RoleMatrix } from "@/components/dashboard/RoleMatrix";
import { ContentSection } from "@/components/layout/ContentSection";
import { getRoles } from "@/lib/server/admin-actions";
import { requirePageAccess } from "@/lib/server/auth";

export const metadata: Metadata = { title: "Roles" };

export default async function RolesPage() {
  await requirePageAccess("/dashboard/admin/roles");
  const roles = await getRoles();

  return (
    <div className="space-y-6">
      <AdminRolesPanel roles={roles} />
      <ContentSection title="Pages by role">
        <RoleMatrix roles={roles} />
      </ContentSection>
    </div>
  );
}
