import type { ReactNode } from "react";
import { FileCheck, PackageCheck, Star, TriangleAlert, Truck, UserPlus } from "lucide-react";
import { ContentSection } from "@/components/layout/ContentSection";
import { Page } from "@/components/layout/Page";
import { Badge, BarList, Progress, ProgressRing, Timeline } from "@/components/ui";
import { Approvals } from "./Approvals";
import { Costs } from "./Costs";
import { goals, pipeline, stock } from "./data";
import { OrderWatch } from "./OrderWatch";
import { Planning } from "./Planning";
import { SalesFigures } from "./SalesFigures";
import { SalesTeam } from "./SalesTeam";
import { Shipments } from "./Shipments";

const activity = [
  { id: "1", icon: PackageCheck, title: "Order SO-9148 is packed", time: "4 min ago" },
  { id: "2", icon: TriangleAlert, title: "Lisbon is almost full", time: "26 min ago" },
  { id: "3", icon: UserPlus, title: "Fjord Outdoor is a new customer", time: "1 hour ago" },
  { id: "4", icon: FileCheck, title: "Helix Biotech signed the contract", time: "2 hours ago" },
  { id: "5", icon: Truck, title: "Truck to Oslo left on time", time: "3 hours ago" },
  { id: "6", icon: Star, title: "Orchid Travel gave 5 of 5", time: "Yesterday" },
];

/** What a dashboard can look like, with only components of `src/components/ui`. The numbers are in data.ts. */
export function SampleOverview({ actions }: { actions: ReactNode }) {
  return (
    <Page
      width="full"
      title="Overview"
      description={<>Sales, orders and deliveries of a wholesale company. <Badge variant="outline">Sample data</Badge></>}
      actions={actions}
    >
      <SalesFigures />

      <OrderWatch />

      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <ContentSection title="Goals of this year">
          <ul className="divide-y divide-border rounded-lg border border-border">
            {goals.map(({ label, value, detail, tone }) => (
              <li key={label} className="flex items-center gap-4 px-4 py-3">
                <ProgressRing label={label} value={value} tone={tone} className="size-16" />
                <div>
                  <p className="font-medium">{label}</p>
                  <p className="text-muted-foreground">{detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </ContentSection>
        <Approvals />
        <ContentSection title="Latest activity">
          <Timeline items={activity} />
        </ContentSection>
      </div>

      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <SalesTeam />
        <ContentSection title="From enquiry to sale" description="This quarter, and the share of all enquiries.">
          <BarList
            items={pipeline.map((step) => ({ ...step, hint: `${Math.round((step.value / pipeline[0].value) * 100)}%` }))}
          />
        </ContentSection>
      </div>

      <Shipments />

      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <Costs />
        <ContentSection title="Room in the warehouses" description="Above 95% nothing more fits.">
          <div className="space-y-4 rounded-lg border border-border p-4">
            {stock.map(({ place, used }) => (
              <Progress
                key={place}
                label={place}
                value={used}
                valueText={used > 95 ? `Full, ${used}%` : used > 90 ? `Almost full, ${used}%` : `${used}%`}
                tone={used > 95 ? "destructive" : used > 90 ? "warning" : "primary"}
              />
            ))}
          </div>
        </ContentSection>
      </div>

      <Planning />
    </Page>
  );
}
