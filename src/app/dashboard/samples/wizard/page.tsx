import type { Metadata } from "next";
import { Page } from "@/components/layout/Page";
import { requirePageAccess } from "@/lib/server/auth";
import { SupplierWizard } from "./SupplierWizard";

export const metadata: Metadata = { title: "Multi-step form" };

export default async function WizardPage() {
  await requirePageAccess("/dashboard/samples/wizard");

  return (
    <Page
      width="narrow"
      title="Add a supplier"
      description="A long form in four short steps. Each step is checked before the next one opens."
    >
      <SupplierWizard />
    </Page>
  );
}
