import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Rough choice on a scale. Show the value beside it; for an exact number use `NumberInput`. */
export function Slider({ className, ...props }: Omit<ComponentProps<"input">, "type">) {
  return (
    <input
      type="range"
      className={cn(
        "h-8 w-full cursor-pointer rounded-sm accent-primary outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 pointer-coarse:h-10",
        className
      )}
      {...props}
    />
  );
}
