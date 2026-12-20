import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const tones = {
  primary: { bar: "bg-primary", track: "bg-primary/15", ring: "text-primary" },
  success: { bar: "bg-success", track: "bg-success/15", ring: "text-success" },
  warning: { bar: "bg-warning", track: "bg-warning/15", ring: "text-warning" },
  destructive: {
    bar: "bg-destructive",
    track: "bg-destructive/15",
    ring: "text-destructive",
  },
};

const clamp = (value: number) => Math.min(100, Math.max(0, value));

interface ProgressProps {
  label: string;
  /** 0 to 100. Leave out while the end is unknown: the bar then runs. */
  value?: number;
  /** Text on the right, e.g. "12 of 40 files". Defaults to the percentage. */
  valueText?: ReactNode;
  tone?: keyof typeof tones;
  /** Keeps the label for screen readers only, e.g. inside a table cell. */
  hideLabel?: boolean;
  className?: string;
}

/** Bar for work in progress or a share of a limit. */
export function Progress({
  label,
  value,
  valueText,
  tone = "primary",
  hideLabel = false,
  className,
}: ProgressProps) {
  const known = value !== undefined;
  const percent = known ? Math.round(clamp(value)) : undefined;

  return (
    <div className={cn("space-y-1.5", className)}>
      {!hideLabel && (
        <div className="flex justify-between gap-4">
          <span className="min-w-0 truncate">{label}</span>
          <span className="shrink-0 text-muted-foreground tabular-nums">
            {valueText ?? (known && `${percent}%`)}
          </span>
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className={cn("h-1.5 overflow-hidden rounded-full", tones[tone].track)}
      >
        <div
          className={cn(
            "h-full rounded-full",
            tones[tone].bar,
            known
              ? "transition-[width] duration-300"
              : "w-1/3 animate-loading-bar motion-reduce:w-full motion-reduce:animate-pulse"
          )}
          style={known ? { width: `${percent}%` } : undefined}
        />
      </div>
    </div>
  );
}

interface ProgressRingProps {
  label: string;
  value: number;
  tone?: keyof typeof tones;
  className?: string;
}

/** Round version for one headline percentage. */
export function ProgressRing({
  label,
  value,
  tone = "primary",
  className,
}: ProgressRingProps) {
  const percent = Math.round(clamp(value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className={cn("relative size-20", tones[tone].ring, className)}
    >
      <svg viewBox="0 0 40 40" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" strokeWidth="4" opacity="0.15" />
        <circle
          cx="20"
          cy="20"
          r="17"
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          pathLength="100"
          strokeDasharray={`${percent} 100`}
          className="transition-[stroke-dasharray] duration-300"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-base font-semibold text-foreground">
        {percent}%
      </span>
    </div>
  );
}
