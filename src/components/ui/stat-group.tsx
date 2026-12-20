export interface StatItem {
  label: string;
  value: string | number;
  hint?: string;
}

/** Key figures in one divided strip instead of separate cards. */
export function StatGroup({ items }: { items: StatItem[] }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border lg:grid-cols-4">
      {items.map(({ label, value, hint }) => (
        <div key={label} className="bg-background px-4 py-3">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
          {hint && <dd className="text-xs text-muted-foreground">{hint}</dd>}
        </div>
      ))}
    </dl>
  );
}
