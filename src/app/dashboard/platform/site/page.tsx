import type { Metadata } from "next";
import { SiteSettings } from "@/components/dashboard/platform/SiteSettings";
import { TenancySetting } from "@/components/dashboard/platform/TenancySetting";
import { Page } from "@/components/layout/Page";
import { requirePageAccess } from "@/lib/server/auth";
import { countPeopleWithoutTenant } from "@/lib/server/services/tenancy.service";
import { getSiteConfig } from "@/lib/server/site-config";
import { providerKeysSet } from "@/config/payments";

export const metadata: Metadata = { title: "Site settings" };

export default async function SiteSettingsPage() {
  await requirePageAccess("/dashboard/platform/site");
  const [siteConfig, waiting] = await Promise.all([getSiteConfig(), countPeopleWithoutTenant()]);

  return (
    <Page
      title="Site settings"
      description="Changes apply to everyone right away."
    >
      <TenancySetting multiTenant={siteConfig.multiTenant} waiting={waiting} />
      <SiteSettings
        siteConfig={siteConfig}
        keysSet={{ stripe: providerKeysSet("stripe"), xendit: providerKeysSet("xendit") }}
      />
    </Page>
  );
}
