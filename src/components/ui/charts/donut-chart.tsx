"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { defaultFormat, seriesColor } from "./chart-frame";

interface DonutChartProps {
  title: string;
  description?: string;
  /** Parts of one whole, five at most. Put the rest in "Other". */
  items: { label: string; value: number }[];
  /** Name of the total, shown in the middle. */
  totalLabel: string;
  formatValue?: (value: number) => string;
}

/** Share of a total. The list beside it holds every value. */
export function DonutChart({
  title,
  description,
  items,
  totalLabel,
  formatValue = defaultFormat,
}: DonutChartProps) {
  const [active, setActive] = useState<number | null>(null);
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const share = (value: number) => (total ? (value / total) * 100 : 0);
  const shown = active === null ? null : items[active];

  return (
    <figure className="min-w-0 rounded-lg border border-border p-4">
      <figcaption>
        <h3 className="font-semibold">{title}</h3>
        {description && <p className="text-muted-foreground">{description}</p>}
      </figcaption>
      <div className="mt-4 flex flex-wrap items-center gap-6">
        <div className="relative size-40 shrink-0 max-sm:mx-auto">
          <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
            {items.map((item, index) => {
              const start = share(
                items.slice(0, index).reduce((sum, i) => sum + i.value, 0)
              );
              const size = share(item.value);
              return (
                <circle
                  key={item.label}
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="12"
                  pathLength="100"
                  strokeDasharray={`${Math.max(size - 0.8, 0)} 100`}
                  strokeDashoffset={-start}
                  onPointerEnter={() => setActive(index)}
                  onPointerLeave={() => setActive(null)}
                  className={cn(
                    "transition-opacity",
                    seriesColor[index].text,
                    active !== null && active !== index && "opacity-40"
                  )}
                />
              );
            })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-xl font-semibold">
              {formatValue(shown?.value ?? total)}
            </span>
            <span className="max-w-24 truncate text-xs text-muted-foreground">
              {shown?.label ?? totalLabel}
            </span>
          </div>
        </div>
        <table className="min-w-48 flex-1">
          <caption className="sr-only">{title}</caption>
          <tbody>
            {items.map((item, index) => (
              <tr
                key={item.label}
                className={cn("border-b border-border last:border-0", active === index && "bg-muted")}
                onPointerEnter={() => setActive(index)}
                onPointerLeave={() => setActive(null)}
              >
                <th scope="row" className="py-1.5 text-left font-normal">
                  <span
                    aria-hidden="true"
                    className={cn("mr-2 inline-block size-2.5 rounded-xs", seriesColor[index].bg)}
                  />
                  {item.label}
                </th>
                <td className="text-right tabular-nums">{formatValue(item.value)}</td>
                <td className="w-12 text-right text-muted-foreground tabular-nums">
                  {Math.round(share(item.value))}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
