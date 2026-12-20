import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Buttons that belong together, joined into one block. Use `outline` buttons,
 * or two of the same variant for a main action with a menu.
 */
export function ButtonGroup({
  label,
  className,
  children,
}: {
  /** What the buttons have in common, for screen readers. */
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      data-slot="button-group"
      className={cn(
        "inline-flex [&>*]:rounded-none! [&>*]:focus-visible:z-10 [&>*:first-child]:rounded-l-md! [&>*:last-child]:rounded-r-md! [&>*:not(:first-child)]:-ml-px",
        className
      )}
    >
      {children}
    </div>
  );
}
