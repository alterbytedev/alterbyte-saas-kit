import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { requirePageAccess } from "@/lib/server/auth";
import { ImportCustomers } from "./ImportCustomers";

export const metadata: Metadata = { title: "Import" };

export default async function ImportPage() {
  await requirePageAccess("/dashboard/samples/import");

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="Import customers" description="From a CSV file, such as an export of Excel. This sample checks the rows and saves nothing." />
      <ImportCustomers />
    </div>
  );
}
