import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";

export interface AccordionItem {
  title: string;
  content: ReactNode;
  /** Open when the page loads */
  open?: boolean;
}

/** Questions and answers that open one by one. Plain HTML details: works with a keyboard and a screen reader without script. */
export function Accordion({ items }: { items: readonly AccordionItem[] }) {
  return (
    <div className="divide-y rounded-lg border">
      {items.map((item) => (
        <details key={item.title} open={item.open} className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 font-medium [&::-webkit-details-marker]:hidden">
            {item.title}
            <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <div className="px-4 pb-4 text-muted-foreground">{item.content}</div>
        </details>
      ))}
    </div>
  );
}
