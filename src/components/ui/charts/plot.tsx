"use client";

import { useState, type ReactNode } from "react";
import { useElementWidth } from "@/hooks/use-element-width";
import { cn } from "@/lib/utils";
import { seriesColor, type ChartPoint } from "./chart-frame";

const HEIGHT = 220;
const TOP = 10;
const BOTTOM = 24;

/** 12.5K, 3M. Not Intl: its compact style differs between Node and browsers. */
function compact(value: number): string {
  const [size, unit] = value >= 1e9 ? [1e9, "B"] : value >= 1e6 ? [1e6, "M"] : [1e3, "K"];
  return value === 0 ? "0" : `${Number((value / size).toFixed(1))}${unit}`;
}

/** Round axis steps that end at or above the largest value. */
export function axisTicks(max: number, count = 4): number[] {
  if (max <= 0) return [0, 1];
  const rough = max / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * power >= rough)! * power;
  const steps = Math.ceil(max / step - 1e-9);
  return Array.from({ length: steps + 1 }, (_, i) => Number((i * step).toPrecision(12)));
}

export interface PlotArea {
  /** Width of the space each data point gets. */
  band: number;
  /** Centre of a data point. */
  x: (index: number) => number;
  y: (value: number) => number;
  baseline: number;
  left: number;
  right: number;
  active: number | null;
}

interface PlotProps {
  label: string;
  series: string[];
  data: ChartPoint[];
  /** Largest value to fit, including stacked totals and target lines. */
  max: number;
  formatValue: (value: number) => string;
  /** Draws the marks. */
  children: (area: PlotArea) => ReactNode;
}

/**
 * Axes, grid and the read-out on hover, shared by line and bar charts.
 * Arrow keys move the read-out when the chart has focus.
 */
export function Plot({ label, series, data, max, formatValue, children }: PlotProps) {
  const [ref, width] = useElementWidth<HTMLDivElement>(560);
  const [active, setActive] = useState<number | null>(null);

  const ticks = axisTicks(max);
  const top = ticks[ticks.length - 1];
  const tickText = (value: number) =>
    top >= 10_000 ? compact(value) : value.toLocaleString("en-GB");
  const left = Math.max(...ticks.map((t) => tickText(t).length)) * 7 + 10;
  const right = Math.max(width - 4, left + 1);
  const baseline = HEIGHT - BOTTOM;
  const band = (right - left) / data.length;
  const x = (index: number) => left + band * (index + 0.5);
  const y = (value: number) => baseline - (value / top) * (baseline - TOP);

  const widest = Math.max(...data.map((point) => point.label.length)) * 7 + 12;
  const every = Math.max(1, Math.ceil(widest / band));

  function move(step: number) {
    setActive((prev) =>
      Math.min(data.length - 1, Math.max(0, (prev ?? (step > 0 ? -1 : data.length)) + step))
    );
  }

  return (
    <div ref={ref} className="relative">
      <svg
        width="100%"
        height={HEIGHT}
        role="img"
        aria-label={`${label}. Use the arrow keys to read the values.`}
        tabIndex={0}
        className="block touch-pan-y rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onPointerMove={(event) => {
          const offset = event.clientX - event.currentTarget.getBoundingClientRect().left;
          const index = Math.floor((offset - left) / band);
          setActive(index >= 0 && index < data.length ? index : null);
        }}
        onPointerLeave={() => setActive(null)}
        onBlur={() => setActive(null)}
        onKeyDown={(event) => {
          const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
          if (!step) return;
          event.preventDefault();
          move(step);
        }}
      >
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={left}
              x2={right}
              y1={y(tick)}
              y2={y(tick)}
              className={tick === 0 ? "stroke-input" : "stroke-border"}
            />
            <text
              x={left - 8}
              y={y(tick)}
              dy="0.32em"
              textAnchor="end"
              className="fill-muted-foreground text-xs tabular-nums"
            >
              {tickText(tick)}
            </text>
          </g>
        ))}
        {data.map(
          (point, index) =>
            index % every === 0 && (
              <text
                key={point.label}
                x={x(index)}
                y={HEIGHT - 6}
                textAnchor="middle"
                className="fill-muted-foreground text-xs"
              >
                {point.label}
              </text>
            )
        )}
        {children({ band, x, y, baseline, left, right, active })}
      </svg>
      {active !== null && data[active] && (
        <div
          role="status"
          className={cn(
            "pointer-events-none absolute top-2 z-10 min-w-28 rounded-md border border-border bg-popover px-2.5 py-1.5 text-xs shadow-md",
            x(active) > width / 2 && "-translate-x-full"
          )}
          style={{ left: x(active) + (x(active) > width / 2 ? -band / 2 - 4 : band / 2 + 4) }}
        >
          <p className="mb-1 text-muted-foreground">{data[active].label}</p>
          {series.map((name, index) => (
            <p key={name} className="flex items-center gap-1.5 whitespace-nowrap">
              <span
                aria-hidden="true"
                className={cn("h-0.5 w-2.5", seriesColor[index].bg)}
              />
              <span className="font-semibold tabular-nums">
                {formatValue(data[active].values[index])}
              </span>
              <span className="text-muted-foreground">{name}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
