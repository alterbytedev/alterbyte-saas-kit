"use client";

import { useState, type ComponentProps } from "react";
import { cn } from "@/lib/utils";

interface CodeInputProps
  extends Pick<ComponentProps<"input">, "aria-invalid" | "aria-describedby" | "aria-required"> {
  id?: string;
  name?: string;
  length?: number;
  /** Called when the last digit is filled in. */
  onComplete?: (code: string) => void;
  disabled?: boolean;
}

/**
 * One-time code from an email, text message or app. It is one field drawn as
 * separate boxes, so pasting and filling in from a message keep working.
 */
export function CodeInput({ length = 6, onComplete, disabled, ...field }: CodeInputProps) {
  const [code, setCode] = useState("");
  const [focused, setFocused] = useState(false);

  return (
    <div className={cn("relative inline-flex gap-2", disabled && "opacity-50")}>
      {Array.from({ length }, (_, index) => (
        <span
          key={index}
          aria-hidden="true"
          className={cn(
            "flex h-10 w-9 items-center justify-center rounded-md border border-input text-base font-medium tabular-nums",
            field["aria-invalid"] && "border-destructive",
            focused && index === Math.min(code.length, length - 1) && "border-ring ring-2 ring-ring/30"
          )}
        >
          {code[index]}
        </span>
      ))}
      <input
        {...field}
        value={code}
        inputMode="numeric"
        autoComplete="one-time-code"
        disabled={disabled}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onSelect={(event) => {
          // Typing always continues after the last digit.
          const end = event.currentTarget.value.length;
          if (event.currentTarget.selectionStart !== end) event.currentTarget.setSelectionRange(end, end);
        }}
        onChange={(event) => {
          const next = event.target.value.replace(/\D/g, "").slice(0, length);
          setCode(next);
          if (next.length === length && next !== code) onComplete?.(next);
        }}
        className="absolute inset-0 w-full cursor-text text-base opacity-0"
      />
    </div>
  );
}
