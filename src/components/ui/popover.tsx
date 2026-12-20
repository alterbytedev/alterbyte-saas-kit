"use client";

import type { ReactElement, ReactNode } from "react";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { cn } from "@/lib/utils";
import { usePopupContainer } from "./popup-container";

interface PopoverProps {
  /** The button that opens it. */
  trigger: ReactElement;
  title: string;
  description?: string;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  className?: string;
  children?: ReactNode;
}

/** Small panel next to a button, for an explanation or a few quick options. */
export function Popover({
  trigger,
  title,
  description,
  side = "bottom",
  align = "start",
  className,
  children,
}: PopoverProps) {
  const container = usePopupContainer();
  return (
    <PopoverPrimitive.Root>
      <PopoverPrimitive.Trigger render={trigger} />
      <PopoverPrimitive.Portal container={container}>
        <PopoverPrimitive.Positioner side={side} align={align} sideOffset={6} collisionPadding={8} className="z-50">
          <PopoverPrimitive.Popup
            className={cn(
              "w-72 max-w-(--available-width) space-y-3 rounded-lg border border-border bg-popover p-3 text-sm text-popover-foreground shadow-md outline-none transition-opacity duration-100 data-ending-style:opacity-0 data-starting-style:opacity-0",
              className
            )}
          >
            <div>
              <PopoverPrimitive.Title className="font-semibold">{title}</PopoverPrimitive.Title>
              {description && (
                <PopoverPrimitive.Description className="text-muted-foreground">
                  {description}
                </PopoverPrimitive.Description>
              )}
            </div>
            {children}
          </PopoverPrimitive.Popup>
        </PopoverPrimitive.Positioner>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

/** Wrap a button in it to close the popover when pressed. */
export function PopoverClose({ children }: { children: ReactElement }) {
  return <PopoverPrimitive.Close render={children} />;
}
