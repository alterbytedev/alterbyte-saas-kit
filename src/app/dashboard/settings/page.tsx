import type { Metadata } from "next";
import { SettingsClient } from "@/components/dashboard/SettingsClient";
import { UserStatus } from "@/components/dashboard/platform/UserDetails";
import { ContentSection } from "@/components/layout/ContentSection";
import { PageHeader } from "@/components/layout/PageHeader";
import { DescriptionList } from "@/components/ui/description-list";
import { requirePageAccess } from "@/lib/server/auth";
import { readTenantWords } from "@/lib/server/site-config";
import { findTenant } from "@/lib/server/tenant";

export const metadata: Metadata = { title: "Account settings" };

export default async function SettingsPage() {
  const user = await requirePageAccess("/dashboard/settings");
  const [tenant, words] = await Promise.all([findTenant(user.id), readTenantWords()]);

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Account settings"
        description="Your profile and how you sign in."
      />
      <ContentSection title="Profile">
        <DescriptionList
          items={[
            { label: "Email", value: user.email },
            {
              label: "Email status",
              value: <UserStatus verified={user.emailVerified} />,
            },
            ...(words.multiTenant ? [{ label: "Tenant", value: tenant?.name ?? "None" }] : []),
            { label: "Role", value: tenant ? words.roles[tenant.role] : "Super admin" },
          ]}
        />
      </ContentSection>
      <SettingsClient />
    </div>
  );
}
