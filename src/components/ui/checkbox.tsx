"use client";

import { useEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const boxClass =
  "size-4 shrink-0 cursor-pointer pointer-coarse:size-6 accent-primary outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50";

interface CheckboxProps extends Omit<ComponentProps<"input">, "type"> {
  /** Some, but not all, of the items it stands for are selected. */
  indeterminate?: boolean;
}

export function Checkbox({
  indeterminate = false,
  className,
  ...props
}: CheckboxProps) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <input ref={ref} type="checkbox" className={cn(boxClass, "rounded-sm", className)} {...props} />
  );
}

interface ChoiceProps extends Omit<ComponentProps<"input">, "type"> {
  type: "checkbox" | "radio";
  label: ReactNode;
  description?: string;
}

/**
 * Checkbox or radio button with its label and an explanation; the whole row
 * can be clicked. Wrap related choices in a <fieldset> with a <legend>.
 */
export function Choice({ type, label, description, ...props }: ChoiceProps) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-border px-3 py-2 has-checked:border-primary has-checked:bg-primary-soft has-disabled:cursor-not-allowed has-disabled:opacity-60">
      <input type={type} className={cn(boxClass, "mt-0.5")} {...props} />
      <span className="min-w-0">
        <span className="block font-medium">{label}</span>
        {description && (
          <span className="block text-muted-foreground">{description}</span>
        )}
      </span>
    </label>
  );
}
