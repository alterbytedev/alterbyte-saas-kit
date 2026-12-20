"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { cva } from "class-variance-authority";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

const modalVariants = cva(
  "fixed m-0 overflow-y-auto overscroll-contain border-border bg-background p-0 text-left text-foreground shadow-lg transition-[translate,opacity,display,overlay] transition-discrete duration-200 backdrop:bg-foreground/40 motion-reduce:transition-none",
  {
    variants: {
      side: {
        center:
          "top-1/2 left-1/2 max-h-[85dvh] w-full max-w-[min(90vw,28rem)] -translate-x-1/2 -translate-y-1/2 rounded-lg border opacity-0 open:opacity-100 starting:open:opacity-0",
        left: "inset-y-0 right-auto left-0 h-dvh max-h-none w-72 max-w-[85vw] -translate-x-full border-r open:translate-x-0 starting:open:-translate-x-full",
        right:
          "inset-y-0 right-0 left-auto h-dvh max-h-none w-72 max-w-[85vw] translate-x-full border-l open:translate-x-0 starting:open:translate-x-full",
      },
    },
  }
);

export interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  /** `center` is a dialog; `left` and `right` are slide-in panels. */
  side?: "center" | "left" | "right";
  className?: string;
  children?: ReactNode;
}

/**
 * Base for every dialog and slide-in panel. Built on the native <dialog>, so
 * focus trapping, Escape and the inert background cost no extra JavaScript.
 */
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  side = "center",
  className,
  children,
}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const isPanel = side !== "center";

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={() => onOpenChange(false)}
      onClick={(event) => {
        // Only a click on the backdrop targets the <dialog> element itself.
        if (isPanel && event.target === event.currentTarget) onOpenChange(false);
      }}
      className={cn(modalVariants({ side }), className)}
    >
      <div
        className={cn(
          isPanel ? "flex min-h-full flex-col" : "space-y-4 p-4 sm:p-6"
        )}
      >
        <div
          className={cn(
            isPanel &&
              "flex min-h-12 shrink-0 items-center justify-between gap-2 border-b border-border px-4"
          )}
        >
          <h2 id={titleId} className="text-[0.9375rem] font-semibold">
            {title}
          </h2>
          {description && (
            <p className="mt-1 text-sm wrap-anywhere text-muted-foreground">
              {description}
            </p>
          )}
          {isPanel && (
            <Button
              variant="ghost"
              size="icon"
              aria-label="Close menu"
              onClick={() => onOpenChange(false)}
            >
              <X />
            </Button>
          )}
        </div>
        {children}
      </div>
    </dialog>
  );
}

/** Right-aligned row of dialog buttons. */
export function ModalActions({ children }: { children: ReactNode }) {
  return <div className="flex justify-end gap-2 pt-2">{children}</div>;
}

interface SidePanelProps extends Omit<ModalProps, "side" | "className"> {
  children: ReactNode;
}

/** Slide-in panel for create and edit forms. Full width on phones. */
export function SidePanel({ children, description, ...props }: SidePanelProps) {
  return (
    <Modal {...props} side="right" className="w-full max-w-full sm:w-105">
      <div className="flex flex-1 flex-col gap-4 p-4">
        {description && <p className="text-muted-foreground">{description}</p>}
        {children}
      </div>
    </Modal>
  );
}
