import { requireVerifiedAllPermissions } from "@/lib/server/auth";
import { PageHeader } from "@/components/layout/PageHeader";
import { SettingsClient } from "@/components/dashboard/SettingsClient";

export default async function SettingsPage() {
  await requireVerifiedAllPermissions("app:account");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Account Settings"
        description="Manage your account and security preferences."
      />
      <SettingsClient />
    </div>
  );
}
