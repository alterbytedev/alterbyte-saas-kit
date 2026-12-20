import type { Metadata } from "next";
import { AdminOverview } from "@/components/dashboard/AdminOverview";
import { ContentSection } from "@/components/layout/ContentSection";
import { PageHeader } from "@/components/layout/PageHeader";
import { ButtonLink } from "@/components/ui/button-link";
import { DescriptionList } from "@/components/ui/description-list";
import { PERMISSION_LABELS, PERMISSIONS } from "@/lib/rbac";
import { getPermissionsForRoleAsync } from "@/lib/rbac/role-cache";
import { requireVerifiedAllPermissions } from "@/lib/server/auth";
import { getRolesWithCounts } from "@/lib/server/services/role.service";
import { getUserOverview } from "@/lib/server/services/user.service";
import { getSiteConfig } from "@/lib/server/site-config";

export const metadata: Metadata = { title: "Overview" };

export default async function DashboardPage() {
  const user = await requireVerifiedAllPermissions("app:dashboard");
  const permissions = await getPermissionsForRoleAsync(user.role);

  if (permissions.includes("admin:users")) {
    const [users, roles, site] = await Promise.all([
      getUserOverview(),
      getRolesWithCounts(),
      getSiteConfig(),
    ]);

    return (
      <div className="space-y-4">
        <PageHeader
          title="Overview"
          description="Who has access and how the site is set up."
        />
        <AdminOverview
          users={users}
          roles={roles}
          site={site}
          canManageSite={permissions.includes("admin:site")}
        />
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-4">
      <PageHeader
        title="Overview"
        description="Your account and what you can do here."
        actions={
          permissions.includes("app:account") && (
            <ButtonLink href="/dashboard/settings" variant="outline">
              Account settings
            </ButtonLink>
          )
        }
      />
      <ContentSection title="Your access">
        <DescriptionList
          items={[
            { label: "Email", value: user.email },
            {
              label: "Role",
              value: <span className="capitalize">{user.role}</span>,
            },
            {
              label: "You can",
              value: PERMISSIONS.filter((p) => permissions.includes(p))
                .map((p) => PERMISSION_LABELS[p])
                .join(", "),
            },
          ]}
        />
      </ContentSection>
    </div>
  );
}
