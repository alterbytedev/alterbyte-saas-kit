import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Label and value rows for the facts of one record. In a panel the value is at the
 * right edge. With more room it stands close to its label, so the eye does not
 * have to cross an empty line.
 */
export function DescriptionList({
  items,
  isFramed = false,
}: {
  items: { label: string; value: ReactNode }[];
  /** Inside something with a border, such as `SettingsSection`: leaves out its own outer lines. */
  isFramed?: boolean;
}) {
  return (
    <dl className={cn("@container divide-y divide-border", isFramed ? "px-4 py-1" : "border-y border-border")}>
      {items.map(({ label, value }) => (
        <div
          key={label}
          className="flex min-h-9 items-center justify-between gap-4 py-1.5 @lg:grid @lg:grid-cols-[12rem_minmax(0,1fr)]"
        >
          <dt className="shrink-0 text-muted-foreground">{label}</dt>
          <dd className="min-w-0 text-right wrap-anywhere @lg:text-left">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
