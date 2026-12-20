"use client";

import { ContentSection } from "@/components/layout/ContentSection";
import { BarList, Progress } from "@/components/ui";
import { BarChart, DonutChart, LineChart } from "@/components/ui/charts";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const points = (...series: number[][]) =>
  months.map((label, i) => ({ label, values: series.map((values) => values[i]) }));

const dollars = (value: number) => `$${value.toLocaleString("en-US")}`;

const funnel = [
  { label: "Visited", value: 12480 },
  { label: "Signed up", value: 3120 },
  { label: "Started trial", value: 1404 },
  { label: "Paid", value: 421 },
];

export function ChartGallery() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <LineChart
        title="Revenue"
        description="US dollars per month, 2026"
        series={["Revenue"]}
        area
        target={{ label: "Goal", value: 60000 }}
        formatValue={dollars}
        data={points([38200, 39900, 42100, 41300, 45800, 48200, 47100, 51900, 54400, 57800, 61200, 64900])}
      />
      <LineChart
        title="Response time by region"
        description="Median, in milliseconds, 2026"
        series={["Asia Pacific", "Europe", "Americas"]}
        formatValue={(value) => `${value} ms`}
        data={points(
          [310, 305, 298, 302, 280, 262, 240, 236, 221, 214, 208, 201],
          [182, 180, 176, 190, 184, 171, 168, 170, 160, 158, 151, 149],
          [121, 118, 124, 119, 117, 112, 115, 108, 104, 106, 99, 96]
        )}
      />
      <BarChart
        title="Tickets by channel"
        description="Tickets received per month, 2026"
        series={["Email", "Chat", "Phone"]}
        data={points(
          [210, 198, 224, 240, 232, 251, 244, 238, 262, 270, 255, 236],
          [84, 96, 110, 121, 138, 149, 160, 171, 182, 196, 204, 199],
          [62, 58, 55, 60, 51, 48, 46, 44, 41, 39, 36, 32]
        )}
      />
      <BarChart
        title="Planned and actual spend"
        description="Thousand US dollars per quarter, 2026"
        series={["Planned", "Actual"]}
        layout="grouped"
        formatValue={(value) => `$${value}K`}
        data={[
          { label: "Q1", values: [240, 221] },
          { label: "Q2", values: [260, 274] },
          { label: "Q3", values: [275, 268] },
          { label: "Q4", values: [290, 301] },
        ]}
      />
      <DonutChart
        title="Customers by plan"
        description="Active customers today"
        totalLabel="customers"
        items={[
          { label: "Business", value: 486 },
          { label: "Starter", value: 312 },
          { label: "Enterprise", value: 124 },
          { label: "Partner", value: 41 },
        ]}
      />
      <div className="grid content-start gap-4 rounded-lg border border-border p-4">
        <ContentSection
          title="From visit to paid"
          description="December 2026. The percentage is the share of the step before."
        >
          <BarList
            items={funnel.map((step, i) => ({
              ...step,
              hint: i ? `${Math.round((step.value / funnel[i - 1].value) * 100)}%` : undefined,
            }))}
          />
        </ContentSection>
        <ContentSection title="Usage this month">
          <div className="space-y-3">
            <Progress label="Storage" value={42} valueText="84 of 200 GB" />
            <Progress label="API calls" value={81} valueText="810K of 1M" tone="warning" />
            <Progress label="Seats" value={100} valueText="50 of 50, limit reached" tone="destructive" />
          </div>
        </ContentSection>
      </div>
    </div>
  );
}
