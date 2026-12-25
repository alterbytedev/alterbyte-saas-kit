"use client";

import { useState } from "react";
import { ChevronDown, Download, Printer } from "lucide-react";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  SegmentedControl,
  StatGroup,
} from "@/components/ui";
import { BarChart, DonutChart, LineChart } from "@/components/ui/charts";
import { downloadCsv } from "@/lib/csv";
import { channels, money, periods, regionNames, shortMoney, type Period, type PeriodKey } from "./data";

const options = (Object.keys(periods) as PeriodKey[]).map((value) => ({ value, label: periods[value].label }));
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

function getChange(now: number, before: number, unit: "%" | " pts" = "%") {
  const change = unit === "%" ? ((now - before) / before) * 100 : now - before;
  return { text: `${Math.abs(change).toFixed(1)}${unit}`, direction: change < 0 ? "down" : "up", good: change >= 0 } as const;
}

function getStats({ revenue, orders, ordersBefore, onTime, onTimeBefore, before }: Period) {
  const now = revenue.map(({ values }) => values[0]);
  const [total, totalBefore, count] = [sum(now), sum(revenue.map(({ values }) => values[1])), sum(orders)];
  const late = onTime[onTime.length - 1];
  return [
    { label: "Revenue", value: shortMoney(total), change: getChange(total, totalBefore), hint: before, trend: now },
    { label: "Orders", value: count.toLocaleString("en-GB"), change: getChange(count, ordersBefore), hint: before, trend: orders },
    {
      label: "Average order",
      value: money(total / count),
      change: getChange(total / count, totalBefore / ordersBefore),
      hint: before,
      trend: now.map((value, i) => value / orders[i]),
    },
    { label: "Delivered on time", value: `${late}%`, change: getChange(late, onTimeBefore, " pts"), hint: before, trend: onTime },
  ];
}

/** Key figures and charts of the period chosen at the top. */
export function SalesFigures() {
  const [key, setKey] = useState<PeriodKey>("year");
  const period = periods[key];
  const total = sum(period.revenue.map(({ values }) => values[0]));

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SegmentedControl label="Period" options={options} value={key} onValueChange={setKey} />
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" />}>
            Export
            <ChevronDown />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem
              onClick={() =>
                downloadCsv(`revenue-${key}.csv`, [
                  ["Period", "Revenue (USD)", "Before (USD)"],
                  ...period.revenue.map(({ label, values }) => [label, ...values]),
                ])
              }
            >
              <Download />
              Revenue as CSV
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => window.print()}>
              <Printer />
              Print this page
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <StatGroup items={getStats(period)} />

      <LineChart
        title="Revenue"
        description={`Per ${period.unit}, ${period.before}.`}
        series={["This period", "Period before"]}
        data={period.revenue}
        formatValue={shortMoney}
        target={{ label: "Goal", value: period.goal }}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <BarChart
          title="Revenue by region"
          description="Where the customers are."
          series={regionNames}
          data={period.regions}
          formatValue={shortMoney}
        />
        <DonutChart
          title="Revenue by channel"
          description="How the orders came in."
          totalLabel="Total"
          items={channels.map(({ label, share }) => ({ label, value: total * share }))}
          formatValue={shortMoney}
        />
      </div>
    </>
  );
}
