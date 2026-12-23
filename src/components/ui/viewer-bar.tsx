import type { ReactNode } from "react";
import { ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "./button";

/** Row of buttons above an open file. */
export function ViewerBar({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-1 border-b border-border px-2 py-1">{children}</div>;
}

const STEPS = [0.5, 0.75, 1, 1.5, 2, 3];

/** 1 fits the width of the box. */
export function ZoomButtons({ zoom, onZoom }: { zoom: number; onZoom: (zoom: number) => void }) {
  const step = STEPS.indexOf(zoom);
  return (
    <div className="ml-auto flex items-center gap-1">
      <Button variant="ghost" size="icon" aria-label="Zoom out" disabled={step === 0} onClick={() => onZoom(STEPS[step - 1])}>
        <ZoomOut />
      </Button>
      <span className="w-11 text-center text-muted-foreground tabular-nums" aria-live="polite">{zoom * 100}%</span>
      <Button variant="ghost" size="icon" aria-label="Zoom in" disabled={step === STEPS.length - 1} onClick={() => onZoom(STEPS[step + 1])}>
        <ZoomIn />
      </Button>
    </div>
  );
}
