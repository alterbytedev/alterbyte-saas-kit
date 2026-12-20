import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { SupplierWizard } from "./SupplierWizard";

export const metadata: Metadata = { title: "Multi-step form" };

export default function WizardPage() {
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
