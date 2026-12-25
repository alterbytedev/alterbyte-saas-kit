import type { Metadata } from "next";
import { PlatformOverview } from "@/components/dashboard/platform/PlatformOverview";
import { ContentSection } from "@/components/layout/ContentSection";
import { Page } from "@/components/layout/Page";
import { ButtonLink } from "@/components/ui/button-link";
import { DescriptionList } from "@/components/ui/description-list";
import { requirePageAccess } from "@/lib/server/auth";
import { getPermissions } from "@/lib/server/permissions";
import { getUserOverview } from "@/lib/server/services/user.service";
import { getSiteConfig, readTenantWords } from "@/lib/server/site-config";
import { getActiveTenant } from "@/lib/server/tenant";
import { RANK_DESCRIPTIONS } from "@/lib/rbac";
// samples:start
import { SampleOverview } from "./samples/overview/SampleOverview";
// samples:end

export const metadata: Metadata = { title: "Overview" };

export default async function DashboardPage(
  // samples:start
  { searchParams }: PageProps<"/dashboard">
  // samples:end
) {
  const user = await requirePageAccess("/dashboard");

  // samples:start
  // A dashboard with made-up numbers. docs/guide/samples.md says how to make it yours.
  if ((await searchParams).view !== "real") {
    return (
      <SampleOverview
        actions={
          <ButtonLink href="/dashboard?view=real" variant="outline">
            {user.superAdmin ? "Platform figures" : "Your access"}
          </ButtonLink>
        }
      />
    );
  }
  // samples:end

  if (user.superAdmin) {
    const [users, site] = await Promise.all([getUserOverview(), getSiteConfig()]);
    return (
      <Page width="full" title="Overview" description="Who uses the platform and how the site is set up.">
        <PlatformOverview users={users} site={site} />
      </Page>
    );
  }

  const [tenant, permissions, words] = await Promise.all([getActiveTenant(user), getPermissions(user), readTenantWords()]);

  return (
    <Page
      title="Overview"
      description={`You work in ${tenant.name}.`}
      actions={
        permissions.includes("tenant:read") && (
          <ButtonLink href="/dashboard/tenant" variant="outline">
            {permissions.includes("tenant:manage") ? "Invite and manage people" : "See who is in it"}
          </ButtonLink>
        )
      }
    >
      <ContentSection title="Your access">
        <DescriptionList
          items={[
            { label: "Email", value: user.email },
            ...(words.multiTenant ? [{ label: "Tenant", value: tenant.name }] : []),
            { label: "Role", value: words.roles[tenant.rank] },
            { label: "What it is for", value: RANK_DESCRIPTIONS[tenant.rank] },
          ]}
        />
      </ContentSection>
    </Page>
  );
}
