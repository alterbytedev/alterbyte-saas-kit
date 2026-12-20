import { Check, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StepItem {
  label: string;
  description?: string;
}

interface StepperProps {
  steps: StepItem[];
  /** Index of the current step. Use `steps.length` when everything is done. */
  current: number;
  /** State of the current step. */
  status?: "active" | "loading" | "error";
  /** How far the current step is, 0 to 100. Fills the line to the next step. */
  progress?: number;
  orientation?: "horizontal" | "vertical";
  className?: string;
}

/**
 * Numbered steps joined by a line. The line fills as work moves on; while
 * `loading` without a `progress` value it runs to show work in progress.
 * Horizontal steps show only the current label on phones.
 */
export function Stepper({
  steps,
  current,
  status = "active",
  progress,
  orientation = "horizontal",
  className,
}: StepperProps) {
  const vertical = orientation === "vertical";

  return (
    <ol className={cn("flex", vertical && "flex-col", className)}>
      {steps.map((step, index) => {
        const state =
          index < current ? "done" : index === current ? status : "upcoming";
        const isLast = index === steps.length - 1;

        return (
          <li
            key={step.label}
            aria-current={index === current ? "step" : undefined}
            className={cn(
              "relative flex min-w-0",
              vertical ? "gap-3 pb-6 last:pb-0" : "flex-1 flex-col gap-2 last:flex-none sm:last:max-w-40"
            )}
          >
            {!isLast && (
              <StepLine
                vertical={vertical}
                fill={state === "done" ? 100 : index === current ? progress : 0}
                running={state === "loading" && progress === undefined}
              />
            )}
            <StepMarker state={state} number={index + 1} />
            <div
              className={cn(
                "min-w-0",
                vertical ? "pt-0.5" : "pr-4 max-sm:sr-only",
                !vertical && index === current && "max-sm:not-sr-only"
              )}
            >
              <p
                className={cn(
                  "font-medium",
                  state === "upcoming" && "font-normal text-muted-foreground",
                  state === "error" && "text-destructive"
                )}
              >
                {step.label}
              </p>
              {step.description && (
                <p className="text-xs text-muted-foreground">{step.description}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

type StepState = "done" | "active" | "loading" | "error" | "upcoming";

const markerClass: Record<StepState, string> = {
  done: "border-primary bg-primary text-primary-foreground",
  active: "border-primary bg-background text-primary",
  loading: "border-primary bg-background text-primary",
  error: "border-destructive bg-destructive text-background",
  upcoming: "border-input bg-background text-muted-foreground",
};

const markerLabel: Record<StepState, string> = {
  done: "Completed",
  active: "Current",
  loading: "In progress",
  error: "Failed",
  upcoming: "Not started",
};

function StepMarker({ state, number }: { state: StepState; number: number }) {
  return (
    <span
      className={cn(
        "relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium tabular-nums [&>svg]:size-3.5",
        markerClass[state]
      )}
    >
      {state === "done" && <Check aria-hidden="true" />}
      {state === "error" && <X aria-hidden="true" />}
      {state === "loading" && (
        <Loader2 className="animate-spin" aria-hidden="true" />
      )}
      {(state === "active" || state === "upcoming") && (
        <span aria-hidden="true">{number}</span>
      )}
      <span className="sr-only">{markerLabel[state]}:</span>
    </span>
  );
}

function StepLine({
  vertical,
  fill = 0,
  running,
}: {
  vertical: boolean;
  fill?: number;
  running: boolean;
}) {
  const size = `${Math.min(100, Math.max(0, fill))}%`;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "absolute overflow-hidden bg-border",
        vertical ? "top-6 bottom-0 left-[11px] w-0.5" : "top-[11px] right-0 left-6 h-0.5"
      )}
    >
      {running ? (
        <span
          className={cn(
            "block bg-primary motion-reduce:animate-none",
            vertical ? "size-full animate-pulse" : "h-full w-1/3 animate-loading-bar"
          )}
        />
      ) : (
        <span
          className="block size-full bg-primary transition-[width,height] duration-300"
          style={vertical ? { height: size } : { width: size }}
        />
      )}
    </span>
  );
}
