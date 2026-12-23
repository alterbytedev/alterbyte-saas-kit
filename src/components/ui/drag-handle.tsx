import type { ComponentProps } from "react";
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";

/** The dots someone drags an item by. On a phone the rest of the item still scrolls the page. */
export function DragHandle({ label, className, ...props }: ComponentProps<"button"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={`Move ${label}`}
      title="Drag, or use the arrow keys"
      className={cn(
        "flex size-7 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground outline-none select-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing pointer-coarse:size-10",
        className
      )}
      {...props}
    >
      <GripVertical className="size-4" aria-hidden="true" />
    </button>
  );
}

/** Shows where the item lands. */
export function DropLine() {
  return <li aria-hidden="true" className="h-0.5 rounded-full bg-primary" />;
}
