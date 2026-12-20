import type { Metadata } from "next";
import { ContentSection } from "@/components/layout/ContentSection";
import { PageHeader } from "@/components/layout/PageHeader";
import { requirePageAccess } from "@/lib/server/auth";
import { BudgetTable } from "./BudgetTable";
import { InvoiceTable } from "./InvoiceTable";
import { OrderTable } from "./OrderTable";
import { PriceTable } from "./PriceTable";
import { TableStates } from "./TableStates";

export const metadata: Metadata = { title: "Tables" };

export default async function TablesPage() {
  await requirePageAccess("/dashboard/samples/tables");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tables"
        description="Start with the first one for any list of records. Use the others when the data asks for it."
      />
      <ContentSection
        title="List with bulk actions and export"
        description="Tick rows to act on several at once."
      >
        <InvoiceTable />
      </ContentSection>
      <div className="grid gap-6 xl:grid-cols-2">
        <ContentSection title="Groups with subtotals" description="For budgets and reports.">
          <BudgetTable />
        </ContentSection>
        <ContentSection title="Expandable rows" description="For a few details that do not need a page.">
          <OrderTable />
        </ContentSection>
        <ContentSection title="Edit in place" description="For short lists of similar values.">
          <PriceTable />
        </ContentSection>
        <ContentSection title="Loading, empty and failed" description="Every list needs all three.">
          <TableStates />
        </ContentSection>
      </div>
    </div>
  );
}
