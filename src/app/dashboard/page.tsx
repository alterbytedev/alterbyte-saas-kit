import type { Metadata } from "next";
import { PlatformOverview } from "@/components/dashboard/platform/PlatformOverview";
import { ContentSection } from "@/components/layout/ContentSection";
import { PageHeader } from "@/components/layout/PageHeader";
import { ButtonLink } from "@/components/ui/button-link";
import { DescriptionList } from "@/components/ui/description-list";
import { requirePageAccess } from "@/lib/server/auth";
import { getPermissions } from "@/lib/server/permissions";
import { getUserOverview } from "@/lib/server/services/user.service";
import { getSiteConfig, readTenantWords } from "@/lib/server/site-config";
import { getActiveTenant } from "@/lib/server/tenant";
import { TENANT_ROLE_DESCRIPTIONS } from "@/lib/rbac";

export const metadata: Metadata = { title: "Overview" };

export default async function DashboardPage() {
  const user = await requirePageAccess("/dashboard");

  if (user.superAdmin) {
    const [users, site] = await Promise.all([getUserOverview(), getSiteConfig()]);
    return (
      <div className="space-y-4">
        <PageHeader title="Overview" description="Who uses the platform and how the site is set up." />
        <PlatformOverview users={users} site={site} />
      </div>
    );
  }

  const [tenant, permissions, words] = await Promise.all([getActiveTenant(user), getPermissions(user), readTenantWords()]);

  return (
    <div className="max-w-3xl space-y-4">
      <PageHeader
        title="Overview"
        description={`You work in ${tenant.name}.`}
        actions={
          permissions.includes("tenant:read") && (
            <ButtonLink href="/dashboard/tenant" variant="outline">
              {permissions.includes("tenant:manage") ? "Invite and manage people" : "See who is in it"}
            </ButtonLink>
          )
        }
      />
      <ContentSection title="Your access">
        <DescriptionList
          items={[
            { label: "Email", value: user.email },
            ...(words.multiTenant ? [{ label: "Tenant", value: tenant.name }] : []),
            { label: "Role", value: words.roles[tenant.role] },
            { label: "What it is for", value: TENANT_ROLE_DESCRIPTIONS[tenant.role] },
          ]}
        />
      </ContentSection>
    </div>
  );
}
