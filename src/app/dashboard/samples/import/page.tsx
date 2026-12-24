import type { Metadata } from "next";
import { Page } from "@/components/layout/Page";
import { requirePageAccess } from "@/lib/server/auth";
import { ImportCustomers } from "./ImportCustomers";

export const metadata: Metadata = { title: "Import" };

export default async function ImportPage() {
  await requirePageAccess("/dashboard/samples/import");

  return (
    <Page width="narrow" title="Import customers" description="From a CSV file, such as an export of Excel. This sample checks the rows and saves nothing.">
      <ImportCustomers />
    </Page>
  );
}
