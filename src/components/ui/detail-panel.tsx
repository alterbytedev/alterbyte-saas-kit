"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";
import { useMediaQuery } from "@/hooks/use-media-query";
import { Button } from "./button";
import { SidePanel } from "./modal";

interface DetailPanelProps {
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Details of the selected table row. Docked beside the table on wide screens,
 * so the list stays usable; a slide-in panel everywhere else.
 */
export function DetailPanel({
  title,
  description,
  onClose,
  children,
}: DetailPanelProps) {
  const docked = useMediaQuery("(min-width: 80rem)");

  if (!docked) {
    return (
      <SidePanel
        open
        onOpenChange={(open) => !open && onClose()}
        title={title}
        description={description}
      >
        {children}
      </SidePanel>
    );
  }

  return (
    <aside
      aria-label={title}
      className="sticky top-16 w-80 shrink-0 space-y-4 self-start rounded-lg border border-border p-4"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 wrap-anywhere">
          <h2 className="text-[0.9375rem] font-semibold">{title}</h2>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Close details"
          onClick={onClose}
        >
          <X />
        </Button>
      </div>
      {children}
    </aside>
  );
}
