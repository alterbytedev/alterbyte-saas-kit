"use client";

import { cn } from "@/lib/utils";
import {
  ChartFrame,
  defaultFormat,
  seriesColor,
  type ChartProps,
} from "./chart-frame";
import { Plot } from "./plot";

const GAP = 2;
const MAX_BAR = 24;

interface BarChartProps extends ChartProps {
  /** With several series: parts of a total, or bars side by side to compare. */
  layout?: "stacked" | "grouped";
}

/** Column with a rounded top that stands on the axis. */
function column(x: number, top: number, width: number, height: number, rounded: boolean) {
  const r = rounded ? Math.min(4, width / 2, height) : 0;
  return `M${x},${top + height}V${top + r}q0,${-r} ${r},${-r}h${width - 2 * r}q${r},0 ${r},${r}V${top + height}Z`;
}

/** Amounts per category or period. */
export function BarChart({ layout = "stacked", ...props }: BarChartProps) {
  const { title, series, data, formatValue = defaultFormat } = props;
  const stacked = layout === "stacked";
  const total = (values: number[]) => values.reduce((sum, value) => sum + value, 0);
  const max = Math.max(
    ...data.map(({ values }) => (stacked ? total(values) : Math.max(...values)))
  );

  return (
    <ChartFrame {...props}>
      <Plot label={title} series={series} data={data} max={max} formatValue={formatValue}>
        {({ band, x, y, baseline, active }) => {
          const columns = stacked ? 1 : series.length;
          const barWidth = Math.max(
            2,
            Math.min(MAX_BAR, (band * 0.7 - GAP * (columns - 1)) / columns)
          );
          const groupWidth = barWidth * columns + GAP * (columns - 1);

          return data.map((point, index) => {
            const start = x(index) - groupWidth / 2;
            const topSeries = point.values.findLastIndex((value) => value > 0);
            return (
              <g
                key={point.label}
                className={cn(
                  "transition-opacity",
                  active !== null && active !== index && "opacity-50"
                )}
              >
                {point.values.map((value, s) => {
                  if (value <= 0) return null;
                  const below = stacked ? total(point.values.slice(0, s)) : 0;
                  const top = y(below + value);
                  const bottom = y(below) - (stacked && below > 0 ? GAP : 0);
                  return (
                    <path
                      key={series[s]}
                      d={column(
                        start + (stacked ? 0 : s * (barWidth + GAP)),
                        top,
                        barWidth,
                        Math.max(1, Math.min(bottom, baseline) - top),
                        !stacked || s === topSeries
                      )}
                      className={seriesColor[s].fill}
                    />
                  );
                })}
              </g>
            );
          });
        }}
      </Plot>
    </ChartFrame>
  );
}
