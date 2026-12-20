"use client";

import { useId, useState, type ReactNode } from "react";
import { ChartColumn, Table2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "../button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../table";

export interface ChartPoint {
  label: string;
  /** One value per series, in the same order. Not below zero. */
  values: number[];
}

/** Props shared by every chart. */
export interface ChartProps {
  title: string;
  /** What is measured and over what period. */
  description?: string;
  /** Series names, five at most. Order decides the colour, so keep it stable. */
  series: string[];
  data: ChartPoint[];
  formatValue?: (value: number) => string;
}

/** Series colours in their fixed order. Checked for colour-blind readers. */
export const seriesColor = [
  { text: "text-chart-1", fill: "fill-chart-1", bg: "bg-chart-1" },
  { text: "text-chart-2", fill: "fill-chart-2", bg: "bg-chart-2" },
  { text: "text-chart-3", fill: "fill-chart-3", bg: "bg-chart-3" },
  { text: "text-chart-4", fill: "fill-chart-4", bg: "bg-chart-4" },
  { text: "text-chart-5", fill: "fill-chart-5", bg: "bg-chart-5" },
];

export const defaultFormat = (value: number) => value.toLocaleString("en-GB");

interface ChartFrameProps extends ChartProps {
  /** Shape of the legend key: a line for line charts, a box for the rest. */
  legendKey?: "line" | "box";
  children: ReactNode;
}

/** Title, legend and a switch to the same numbers as a table. */
export function ChartFrame({
  title,
  description,
  series,
  data,
  formatValue = defaultFormat,
  legendKey = "box",
  children,
}: ChartFrameProps) {
  const [asTable, setAsTable] = useState(false);
  const titleId = useId();

  return (
    <figure
      aria-labelledby={titleId}
      className="min-w-0 rounded-lg border border-border p-4"
    >
      <figcaption className="flex items-start justify-between gap-4">
        <div>
          <h3 id={titleId} className="font-semibold">
            {title}
          </h3>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={asTable ? "Show as chart" : "Show as table"}
          title={asTable ? "Show as chart" : "Show as table"}
          onClick={() => setAsTable(!asTable)}
        >
          {asTable ? <ChartColumn /> : <Table2 />}
        </Button>
      </figcaption>
      {series.length > 1 && !asTable && (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {series.map((name, index) => (
            <li key={name} className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={cn(
                  seriesColor[index].bg,
                  legendKey === "line" ? "h-0.5 w-3" : "size-2.5 rounded-xs"
                )}
              />
              {name}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3">
        {asTable ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  <span className="sr-only">Label</span>
                </TableHead>
                {series.map((name) => (
                  <TableHead key={name} className="text-right">
                    {name}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((point) => (
                <TableRow key={point.label}>
                  <TableCell>{point.label}</TableCell>
                  {point.values.map((value, index) => (
                    <TableCell key={series[index]} className="text-right tabular-nums">
                      {formatValue(value)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          children
        )}
      </div>
    </figure>
  );
}
