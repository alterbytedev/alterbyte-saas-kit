"use client";

import { useContext, useEffect, useEffectEvent, useRef, useState, type ComponentProps, type PointerEvent } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { FormContext } from "./form-field";
import { Input } from "./input";
import { SegmentedControl } from "./segmented-control";

interface SignaturePadProps extends Pick<ComponentProps<"input">, "id" | "aria-invalid" | "aria-describedby"> {
  "aria-required"?: boolean;
  /** Sends the picture with the form around it, as text that starts with "data:image/png". */
  name?: string;
  onValueChange?: (picture: string) => void;
}

/** Twice the size on screen, so it stays sharp on paper. */
const WIDTH = 960;
const HEIGHT = 320;

/** Sign with a finger, pen or mouse, or type a name. Says who agreed, but is not a certified signature. */
export function SignaturePad({ id, name, onValueChange, "aria-required": required, ...field }: SignaturePadProps) {
  const [mode, setMode] = useState<"draw" | "type">("draw");
  const [picture, setPicture] = useState("");
  const [typed, setTyped] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const hidden = useRef<HTMLInputElement>(null);
  const last = useRef<{ x: number; y: number }>(undefined);
  const recheck = useContext(FormContext)?.recheck;

  const tell = useEffectEvent(() => {
    onValueChange?.(picture);
    recheck?.();
  });
  const isFirst = useRef(true);
  useEffect(() => {
    if (isFirst.current) isFirst.current = false;
    else tell();
  }, [picture]);

  function getPen() {
    const context = canvas.current!.getContext("2d")!;
    // On white paper, whatever the colours of the screen are.
    context.strokeStyle = context.fillStyle = "#16191d";
    context.lineWidth = 5;
    context.lineCap = context.lineJoin = "round";
    return context;
  }

  function clear() {
    canvas.current?.getContext("2d")?.clearRect(0, 0, WIDTH, HEIGHT);
    setPicture("");
    setTyped("");
  }

  const reset = useEffectEvent(clear);
  useEffect(() => {
    const form = hidden.current?.form;
    const onReset = (event: Event) => queueMicrotask(() => !event.defaultPrevented && reset());
    form?.addEventListener("reset", onReset);
    return () => form?.removeEventListener("reset", onReset);
  }, []);

  function getPoint(event: PointerEvent<HTMLCanvasElement>) {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    return { x: ((event.clientX - left) / width) * WIDTH, y: ((event.clientY - top) / height) * HEIGHT };
  }

  function draw(event: PointerEvent<HTMLCanvasElement>) {
    if (!last.current) return;
    const point = getPoint(event);
    const pen = getPen();
    pen.beginPath();
    pen.moveTo(last.current.x, last.current.y);
    pen.lineTo(point.x, point.y);
    pen.stroke();
    last.current = point;
  }

  function type(text: string) {
    setTyped(text);
    const pen = getPen();
    pen.clearRect(0, 0, WIDTH, HEIGHT);
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.font = "italic 110px 'Snell Roundhand', 'Segoe Script', 'Brush Script MT', cursive";
    pen.fillText(text.trim(), WIDTH / 2, HEIGHT / 2, WIDTH - 80);
    setPicture(text.trim() ? canvas.current!.toDataURL("image/png") : "");
  }

  return (
    <div className="max-w-120 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <SegmentedControl
          label="How to sign"
          value={mode}
          onValueChange={(next) => {
            clear();
            setMode(next);
          }}
          options={[{ value: "draw", label: "Draw" }, { value: "type", label: "Type" }]}
        />
        <Button variant="ghost" size="sm" disabled={!picture} onClick={clear}>Clear</Button>
      </div>
      {mode === "type" && (
        <Input id={id} aria-label="Your full name" aria-required={required} placeholder="Your full name" autoComplete="name" value={typed} onChange={(event) => type(event.target.value)} {...field} />
      )}
      <div className={cn("relative overflow-hidden rounded-lg border border-input bg-white", field["aria-invalid"] && "border-destructive")}>
        <canvas
          ref={canvas}
          width={WIDTH}
          height={HEIGHT}
          role="img"
          aria-label={picture ? "Your signature" : "Place for your signature"}
          onPointerDown={(event) => {
            if (mode !== "draw") return;
            event.currentTarget.setPointerCapture(event.pointerId);
            last.current = getPoint(event);
            draw(event); // A dot counts too.
          }}
          onPointerMove={draw}
          onPointerUp={() => {
            if (last.current) setPicture(canvas.current!.toDataURL("image/png"));
            last.current = undefined;
          }}
          onPointerCancel={() => (last.current = undefined)}
          className={cn("block aspect-3/1 w-full", mode === "draw" && "cursor-crosshair touch-none")}
        />
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-6 bottom-8 border-b border-dashed border-black/25" />
        {!picture && mode === "draw" && <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-xs text-black/60">Sign above the line</span>}
      </div>
      {name && <input ref={hidden} type="hidden" name={name} value={picture} />}
    </div>
  );
}
