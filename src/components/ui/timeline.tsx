import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export interface TimelineItem {
  id: string;
  icon: LucideIcon;
  title: ReactNode;
  /** When it happened, already formatted. */
  time: string;
  /** Comment text or other detail under the title. */
  body?: ReactNode;
}

/** History of a record, joined by a line. Pass items in the order to show them. */
export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <ol>
      {items.map(({ id, icon: Icon, title, time, body }) => (
        <li key={id} className="group relative flex gap-3 pb-4 last:pb-0">
          <span
            aria-hidden="true"
            className="absolute top-6 bottom-0 left-3 w-px bg-border group-last:hidden"
          />
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-muted-foreground">
            <Icon className="size-3.5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1 pt-0.5">
            <div className="flex flex-wrap justify-between gap-x-4">
              <p className="min-w-0 wrap-anywhere">{title}</p>
              <p className="text-xs leading-5 text-muted-foreground">{time}</p>
            </div>
            {body && (
              <div className="mt-1.5 rounded-md border border-border px-3 py-2 wrap-anywhere">
                {body}
              </div>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
