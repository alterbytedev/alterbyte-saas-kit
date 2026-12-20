import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { requirePageAccess } from "@/lib/server/auth";
import { SupplierWizard } from "./SupplierWizard";

export const metadata: Metadata = { title: "Multi-step form" };

export default async function WizardPage() {
  await requirePageAccess("/dashboard/samples/wizard");

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        title="Add a supplier"
        description="A long form in four short steps. Each step is checked before the next one opens."
      />
      <SupplierWizard />
    </div>
  );
}
