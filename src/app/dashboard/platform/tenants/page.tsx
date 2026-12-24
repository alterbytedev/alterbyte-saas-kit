import type { Metadata } from "next";
import { CreateTenant } from "@/components/dashboard/platform/CreateTenant";
import { TenantTable } from "@/components/dashboard/platform/TenantTable";
import { Page } from "@/components/layout/Page";
import { requirePageAccess } from "@/lib/server/auth";

export const metadata: Metadata = { title: "Tenants" };

export default async function TenantsPage() {
  await requirePageAccess("/dashboard/platform/tenants");

  return (
    <Page
      width="full"
      title="Tenants"
      description="Every customer on the platform. Each has its own people and data, and its admins manage them."
      actions={<CreateTenant />}
    >
      <TenantTable />
    </Page>
  );
}
