"use client";

import { cn } from "@/lib/utils";
import {
  ChartFrame,
  defaultFormat,
  seriesColor,
  type ChartProps,
} from "./chart-frame";
import { Plot } from "./plot";

interface LineChartProps extends ChartProps {
  /** Tints the space under the line. Best with one series. */
  area?: boolean;
  /** Dashed line for a goal or limit. */
  target?: { label: string; value: number };
}

/** Change over time. */
export function LineChart({ area = false, target, ...props }: LineChartProps) {
  const { title, series, data, formatValue = defaultFormat } = props;
  const max = Math.max(target?.value ?? 0, ...data.flatMap((p) => p.values));
  const last = data.length - 1;

  return (
    <ChartFrame {...props} legendKey="line">
      <Plot label={title} series={series} data={data} max={max} formatValue={formatValue}>
        {({ x, y, baseline, left, right, active }) => (
          <>
            {active !== null && (
              <line x1={x(active)} x2={x(active)} y1={10} y2={baseline} className="stroke-input" />
            )}
            {target && (
              <g>
                <line
                  x1={left}
                  x2={right}
                  y1={y(target.value)}
                  y2={y(target.value)}
                  strokeWidth="1.5"
                  strokeDasharray="6 4"
                  className="stroke-muted-foreground"
                />
                <text
                  x={left + 4}
                  y={y(target.value) - 6}
                  className="fill-muted-foreground text-xs"
                >
                  {target.label} {formatValue(target.value)}
                </text>
              </g>
            )}
            {series.map((name, s) => {
              const line = data
                .map((point, i) => `${i ? "L" : "M"}${x(i)},${y(point.values[s])}`)
                .join("");
              const dot = active ?? last;
              return (
                <g key={name} className={seriesColor[s].text}>
                  {area && (
                    <path
                      d={`${line}L${x(last)},${baseline}L${x(0)},${baseline}Z`}
                      className={cn(seriesColor[s].fill, "opacity-10")}
                    />
                  )}
                  <path
                    d={line}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <circle
                    cx={x(dot)}
                    cy={y(data[dot].values[s])}
                    r="4"
                    strokeWidth="2"
                    className={cn(seriesColor[s].fill, "stroke-background")}
                  />
                </g>
              );
            })}
          </>
        )}
      </Plot>
    </ChartFrame>
  );
}
