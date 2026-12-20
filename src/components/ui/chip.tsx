"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";

/** A chosen value that can be taken away, e.g. an active filter. For a plain label use `Badge`. */
export function Chip({
  label,
  onRemove,
  children,
}: {
  /** Name of the value, for the remove button. */
  label: string;
  onRemove: () => void;
  /** Shown instead of the label, e.g. "Status: Open". */
  children?: ReactNode;
}) {
  return (
    <span className="inline-flex h-6 max-w-full items-center rounded-md bg-accent pl-2 text-xs font-medium pointer-coarse:h-8">
      <span className="truncate">{children ?? label}</span>
      <button
        type="button"
        aria-label={`Remove ${label}`}
        onClick={onRemove}
        className="ml-0.5 inline-flex h-full w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:w-8"
      >
        <X className="size-3" aria-hidden="true" />
      </button>
    </span>
  );
}
