import { ArrowDown, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { Sparkline } from "./charts/sparkline";

export interface StatItem {
  label: string;
  value: string | number;
  hint?: string;
  /** Change against an earlier period. Name that period in `hint`. */
  change?: { text: string; direction: "up" | "down"; good: boolean };
  /** Recent values, oldest first, drawn as a small line. */
  trend?: number[];
}

/** Key figures in one divided strip instead of separate cards. */
export function StatGroup({ items }: { items: StatItem[] }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border lg:grid-cols-4">
      {items.map(({ label, value, hint, change, trend }) => (
        <div key={label} className="relative bg-background px-4 py-3">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="text-2xl font-semibold">{value}</dd>
          {(change || hint) && (
            <dd className="text-xs text-muted-foreground">
              {change && <Change {...change} />} {hint}
            </dd>
          )}
          {trend && (
            <dd className="absolute top-4 right-4 max-sm:hidden">
              <Sparkline values={trend} />
            </dd>
          )}
        </div>
      ))}
    </dl>
  );
}

function Change({ text, direction, good }: NonNullable<StatItem["change"]>) {
  const Icon = direction === "up" ? ArrowUp : ArrowDown;
  return (
    <span
      className={cn("font-medium", good ? "text-success" : "text-destructive")}
    >
      <Icon className="mb-0.5 inline size-3" aria-hidden="true" />
      {text}
    </span>
  );
}
