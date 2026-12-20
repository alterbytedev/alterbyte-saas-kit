import type { Metadata } from "next";
import { AdminSiteConfig } from "@/components/dashboard/AdminSiteConfig";
import { PageHeader } from "@/components/layout/PageHeader";
import { requireVerifiedAllPermissions } from "@/lib/server/auth";
import { getSiteConfig } from "@/lib/server/site-config";

export const metadata: Metadata = { title: "Site settings" };

export default async function SiteSettingsPage() {
  await requireVerifiedAllPermissions("admin:site");
  const siteConfig = await getSiteConfig();

  return (
    <div className="max-w-3xl space-y-4">
      <PageHeader
        title="Site settings"
        description="Changes apply to everyone right away."
      />
      <AdminSiteConfig siteConfig={siteConfig} />
    </div>
  );
}
