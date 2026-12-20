export interface BarListItem {
  label: string;
  value: number;
  /** Second figure after the value, e.g. a share of the step before. */
  hint?: string;
}

/**
 * Ranked bars with their values: totals by category, or the stages of a funnel.
 * Bars are drawn against `max`, or the largest value when it is left out.
 */
export function BarList({ items, max }: { items: BarListItem[]; max?: number }) {
  const full = Math.max(max ?? Math.max(...items.map((i) => i.value)), 1);
  const hasHints = items.some((item) => item.hint);

  return (
    <ul className="grid grid-cols-[minmax(0,auto)_1fr_auto] gap-x-3 border-t border-border pt-1">
      {items.map(({ label, value, hint }) => (
        <li
          key={label}
          className="col-span-full grid min-h-8 grid-cols-subgrid items-center"
        >
          <span className="max-w-36 truncate" title={label}>
            {label}
          </span>
          <span className="h-2 rounded-xs bg-accent" aria-hidden="true">
            <span
              className="block h-full rounded-xs bg-primary"
              style={{ width: `${(value / full) * 100}%` }}
            />
          </span>
          <span className="min-w-8 text-right tabular-nums">
            {value.toLocaleString("en-GB")}
            {hasHints && (
              <span className="ml-2 inline-block w-10 text-muted-foreground">
                {hint}
              </span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
