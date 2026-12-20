import type { ReactNode } from "react";

/** Label and value rows for the facts of one record. */
export function DescriptionList({
  items,
}: {
  items: { label: string; value: ReactNode }[];
}) {
  return (
    <dl className="divide-y divide-border border-y border-border">
      {items.map(({ label, value }) => (
        <div
          key={label}
          className="flex min-h-9 items-center justify-between gap-4 py-1.5"
        >
          <dt className="shrink-0 text-muted-foreground">{label}</dt>
          <dd className="min-w-0 text-right wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
