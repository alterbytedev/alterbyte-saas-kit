import type { Metadata } from "next";
import { SiteSettings } from "@/components/dashboard/platform/SiteSettings";
import { PageHeader } from "@/components/layout/PageHeader";
import { requirePageAccess } from "@/lib/server/auth";
import { getSiteConfig } from "@/lib/server/site-config";

export const metadata: Metadata = { title: "Site settings" };

export default async function SiteSettingsPage() {
  await requirePageAccess("/dashboard/platform/site");
  const siteConfig = await getSiteConfig();

  return (
    <div className="max-w-3xl space-y-4">
      <PageHeader
        title="Site settings"
        description="Changes apply to everyone right away."
      />
      <SiteSettings siteConfig={siteConfig} />
    </div>
  );
}
