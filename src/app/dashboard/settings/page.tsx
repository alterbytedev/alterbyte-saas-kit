import type { Metadata } from "next";
import { SettingsClient } from "@/components/dashboard/SettingsClient";
import { UserStatus } from "@/components/dashboard/UserDetails";
import { ContentSection } from "@/components/layout/ContentSection";
import { PageHeader } from "@/components/layout/PageHeader";
import { DescriptionList } from "@/components/ui/description-list";
import { requireVerifiedAllPermissions } from "@/lib/server/auth";

export const metadata: Metadata = { title: "Account settings" };

export default async function SettingsPage() {
  const user = await requireVerifiedAllPermissions("app:account");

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
            {
              label: "Role",
              value: <span className="capitalize">{user.role}</span>,
            },
          ]}
        />
      </ContentSection>
      <SettingsClient />
    </div>
  );
}
