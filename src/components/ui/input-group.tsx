import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/**
 * One field made of an `Input` with text, an icon or a button at its ends.
 * Put `InputGroupText`, `Input` and `Button` inside, in reading order.
 */
export function InputGroup({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      role="group"
      className={cn(
        "flex h-8 w-full min-w-0 items-center overflow-hidden rounded-md border border-input transition-colors pointer-coarse:h-10",
        "has-[input:focus-visible]:border-ring has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring/30 has-aria-invalid:border-destructive has-[input:disabled]:opacity-50",
        "[&_[data-slot=input]]:h-full [&_[data-slot=input]]:flex-1 [&_[data-slot=input]]:rounded-none [&_[data-slot=input]]:border-0 [&_[data-slot=input]]:ring-0",
        "[&>[data-slot=button]]:h-full [&>[data-slot=button]]:rounded-none",
        className
      )}
      {...props}
    />
  );
}

/** Fixed text or an icon at an end of the field, e.g. "https://" or "kg". */
export function InputGroupText({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "flex h-full shrink-0 items-center px-2.5 text-muted-foreground not-has-[svg]:bg-muted not-has-[svg]:first:border-r not-has-[svg]:last:border-l border-border has-[svg]:first:pr-0 has-[svg]:last:pl-0 [&_svg]:size-4",
        className
      )}
      {...props}
    />
  );
}
