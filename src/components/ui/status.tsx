import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const tones = {
  success: "bg-success",
  warning: "bg-warning",
  destructive: "bg-destructive",
  neutral: "bg-muted-foreground",
};

/** State of a record: a coloured dot plus its name, so colour is never the only cue. */
export function Status({
  tone,
  children,
}: {
  tone: keyof typeof tones;
  children: ReactNode;
}) {
  return (
    <span className="inline-flex items-center align-top gap-1.5 whitespace-nowrap">
      <span
        aria-hidden="true"
        className={cn("size-1.5 shrink-0 rounded-full", tones[tone])}
      />
      {children}
    </span>
  );
}
