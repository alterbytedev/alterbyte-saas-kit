import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/** Turning circle for a short wait. Give a `label` unless text beside it says what is loading. */
export function Spinner({ label, className }: { label?: string; className?: string }) {
  return (
    <span role={label ? "status" : undefined} className="inline-flex">
      <Loader2
        data-slot="spinner"
        aria-hidden="true"
        className={cn("size-4 animate-spin", className)}
      />
      {label && <span className="sr-only">{label}</span>}
    </span>
  );
}
