"use client";

import type { ReactElement } from "react";
import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip";
import { usePopupContainer } from "./popup-container";

interface TooltipProps {
  text: string;
  side?: "top" | "right" | "bottom" | "left";
  /** One button or link. An icon button still needs its own `aria-label`. */
  children: ReactElement;
}

/** Short name or hint on hover and focus. Touch screens do not show it, so never put needed facts here. */
export function Tooltip({ text, side = "top", children }: TooltipProps) {
  const container = usePopupContainer();
  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger delay={300} render={children} />
      <TooltipPrimitive.Portal container={container}>
        <TooltipPrimitive.Positioner side={side} sideOffset={6} className="z-50">
          <TooltipPrimitive.Popup className="max-w-60 rounded-md bg-foreground px-2 py-1 text-xs text-background transition-opacity duration-100 data-ending-style:opacity-0 data-starting-style:opacity-0">
            {text}
          </TooltipPrimitive.Popup>
        </TooltipPrimitive.Positioner>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}
