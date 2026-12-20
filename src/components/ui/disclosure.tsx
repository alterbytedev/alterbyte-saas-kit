import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";

/** Section that opens on click. Give several the same `name` to keep one open. */
export function Disclosure({
  title,
  name,
  defaultOpen,
  children,
}: {
  title: string;
  name?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <details name={name} open={defaultOpen} className="group border-b border-border">
      <summary className="flex min-h-9 cursor-pointer list-none items-center gap-2 rounded-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:min-h-11 [&::-webkit-details-marker]:hidden">
        <ChevronRight
          className="size-4 text-muted-foreground transition-transform group-open:rotate-90"
          aria-hidden="true"
        />
        {title}
      </summary>
      <div className="pb-3 pl-6 text-muted-foreground">{children}</div>
    </details>
  );
}
