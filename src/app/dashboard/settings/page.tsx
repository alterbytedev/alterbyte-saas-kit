import type { Metadata } from "next";
import { ChangePassword } from "@/components/dashboard/ChangePassword";
import { SecuritySettings } from "@/components/dashboard/SecuritySettings";
import { UserStatus } from "@/components/dashboard/platform/UserDetails";
import { Page } from "@/components/layout/Page";
import { SettingsSection } from "@/components/layout/SettingsSection";
import { DescriptionList } from "@/components/ui/description-list";
import { requirePageAccess } from "@/lib/server/auth";
import { isPasskeyAllowed, isTwoFactorAllowed, readTenantWords } from "@/lib/server/site-config";
import { findTenant } from "@/lib/server/tenant";

export const metadata: Metadata = { title: "Account settings" };

export default async function SettingsPage() {
  const user = await requirePageAccess("/dashboard/settings");
  const [tenant, words, twoFactorAllowed, passkeyAllowed] = await Promise.all([
    findTenant(user.id),
    readTenantWords(),
    isTwoFactorAllowed(),
    isPasskeyAllowed(),
  ]);

  return (
    <Page
      title="Account settings"
      description="Your profile and how you sign in."
    >
      <SettingsSection title="Profile" description="Who you are here and what you can do.">
        <DescriptionList
          isFramed
          items={[
            { label: "Email", value: user.email },
            {
              label: "Email status",
              value: <UserStatus verified={user.emailVerified} />,
            },
            ...(words.multiTenant ? [{ label: "Tenant", value: tenant?.name ?? "None" }] : []),
            { label: "Role", value: words.roles[tenant?.rank ?? "super-admin"] },
          ]}
        />
      </SettingsSection>
      <ChangePassword />
      <SecuritySettings twoFactorAllowed={twoFactorAllowed} passkeyAllowed={passkeyAllowed} hasTwoFactor={user.twoFactorEnabled} />
    </Page>
  );
}
