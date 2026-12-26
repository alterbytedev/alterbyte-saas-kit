"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { cva } from "class-variance-authority";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { PopupContainerContext } from "./popup-container";

const modalVariants = cva(
  "fixed m-0 overflow-y-auto whitespace-normal overscroll-contain border-border bg-background p-0 text-left text-foreground shadow-lg transition-[translate,opacity,display,overlay] transition-discrete duration-200 backdrop:bg-foreground/40 motion-reduce:transition-none",
  {
    variants: {
      side: {
        center:
          "top-1/2 left-1/2 max-h-[85dvh] w-full -translate-x-1/2 -translate-y-1/2 rounded-lg border opacity-0 open:opacity-100 starting:open:opacity-0",
        full: "inset-0 h-dvh max-h-none w-screen max-w-none opacity-0 open:opacity-100 starting:open:opacity-0",
        left: "inset-y-0 right-auto left-0 h-dvh max-h-none w-72 max-w-[85vw] -translate-x-full border-r open:translate-x-0 starting:open:-translate-x-full",
        right:
          "inset-y-0 right-0 left-auto h-dvh max-h-none w-72 max-w-[85vw] translate-x-full border-l open:translate-x-0 starting:open:translate-x-full",
        top: "inset-x-0 top-0 bottom-auto max-h-[85dvh] w-screen max-w-none -translate-y-full border-b open:translate-y-0 starting:open:-translate-y-full",
        bottom:
          "inset-x-0 top-auto bottom-0 max-h-[85dvh] w-screen max-w-none translate-y-full rounded-t-xl border-t open:translate-y-0 starting:open:translate-y-full",
      },
      size: { sm: "", default: "", lg: "", xl: "" },
    },
    compoundVariants: [
      { side: "center", size: "sm", class: "max-w-[min(90vw,22rem)]" },
      { side: "center", size: "default", class: "max-w-[min(90vw,28rem)]" },
      { side: "center", size: "lg", class: "max-w-[min(92vw,42rem)]" },
      { side: "center", size: "xl", class: "max-w-[min(94vw,64rem)]" },
    ],
  }
);

export interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  /**
   * `center` is a dialog, `full` covers the screen, the others slide in from
   * that edge. `left` and `right` leave the padding to their content.
   */
  side?: "center" | "full" | "left" | "right" | "top" | "bottom";
  /** Width of a `center` dialog. */
  size?: "sm" | "default" | "lg" | "xl";
  /** Buttons that stay in view while long content scrolls. */
  footer?: ReactNode;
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
  size = "default",
  footer,
  className,
  children,
}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const hasBar = side !== "center" || !!footer;
  const isSheet = side === "left" || side === "right";

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const heading = (
    <h2 id={titleId} className="text-[0.9375rem] font-semibold">
      {title}
    </h2>
  );
  const intro = description && (
    <p className="text-sm wrap-anywhere text-muted-foreground">{description}</p>
  );

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={(event) => {
        // A dialog opened from inside this one closes by itself.
        if (event.target === event.currentTarget) onOpenChange(false);
      }}
      onClick={(event) => {
        // Only a click on the backdrop targets the <dialog> element itself.
        if (side !== "center" && event.target === event.currentTarget) onOpenChange(false);
      }}
      className={cn(modalVariants({ side, size }), className)}
    >
      <PopupContainerContext value={ref}>
        {hasBar ? (
          <div className="flex min-h-full flex-col">
            <div className="sticky top-0 z-10 flex min-h-12 shrink-0 items-center justify-between gap-2 border-b border-border bg-background px-4">
              {heading}
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close"
                onClick={() => onOpenChange(false)}
              >
                <X />
              </Button>
            </div>
            {isSheet ? (
              <>
                {intro}
                {children}
              </>
            ) : (
              <div className="flex-1 space-y-4 p-4 sm:p-6">
                {intro}
                {children}
              </div>
            )}
            {footer && (
              <div className="sticky bottom-0 z-10 flex shrink-0 justify-end gap-2 border-t border-border bg-background px-4 py-3">
                {footer}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4 p-4 sm:p-6">
            <div className="space-y-1">
              {heading}
              {intro}
            </div>
            {children}
          </div>
        )}
      </PopupContainerContext>
    </dialog>
  );
}

/** Right-aligned row of dialog buttons. */
export function ModalActions({ children }: { children: ReactNode }) {
  return <div className="flex justify-end gap-2 pt-2">{children}</div>;
}

interface SidePanelProps extends Omit<ModalProps, "side" | "size" | "className"> {
  side?: "left" | "right";
  children: ReactNode;
}

/** Slide-in panel for create and edit forms. Full width on phones. */
export function SidePanel({ children, description, side = "right", ...props }: SidePanelProps) {
  return (
    <Modal {...props} side={side} className="w-full max-w-full sm:w-105">
      <div className="flex flex-1 flex-col gap-4 p-4">
        {description && <p className="text-muted-foreground">{description}</p>}
        {children}
      </div>
    </Modal>
  );
}
