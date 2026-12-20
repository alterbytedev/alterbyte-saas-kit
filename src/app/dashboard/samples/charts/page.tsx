import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatGroup } from "@/components/ui/stat-group";
import { requirePageAccess } from "@/lib/server/auth";
import { ChartGallery } from "./ChartGallery";

export const metadata: Metadata = { title: "Charts" };

export default async function ChartsPage() {
  await requirePageAccess("/dashboard/samples/charts");

  return (
    <div className="space-y-4">
      <PageHeader
        title="Charts"
        description="Point at a chart to read its values, or switch it to a table."
      />
      <StatGroup
        items={[
          {
            label: "Revenue",
            value: "$64,900",
            change: { text: "6.0%", direction: "up", good: true },
            hint: "vs November",
            trend: [47, 52, 54, 58, 61, 65],
          },
          {
            label: "Active customers",
            value: "963",
            change: { text: "2.1%", direction: "up", good: true },
            hint: "vs November",
            trend: [880, 902, 911, 930, 943, 963],
          },
          {
            label: "Cancelled",
            value: "18",
            change: { text: "5", direction: "up", good: false },
            hint: "vs November",
            trend: [12, 15, 11, 14, 13, 18],
          },
          {
            label: "First reply",
            value: "2h 14m",
            change: { text: "22m", direction: "down", good: true },
            hint: "vs November",
            trend: [201, 188, 176, 169, 156, 134],
          },
        ]}
      />
      <ChartGallery />
    </div>
  );
}
