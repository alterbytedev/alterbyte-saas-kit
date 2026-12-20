"use client";

import { useId, type ReactNode } from "react";

interface SegmentedControlProps<T extends string> {
  /** What is being chosen, for screen readers. */
  label: string;
  options: { value: T; label: ReactNode }[];
  value: T;
  onValueChange: (value: T) => void;
}

/** Choice of one from two to five short options that applies at once, e.g. Day, Week, Month. */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onValueChange,
}: SegmentedControlProps<T>) {
  const name = useId();
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex h-8 rounded-lg bg-muted p-[3px] pointer-coarse:h-10">
      {options.map((option) => (
        <label
          key={option.value}
          className="relative inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 font-medium whitespace-nowrap text-muted-foreground hover:text-foreground has-checked:bg-background has-checked:text-foreground has-checked:shadow-sm has-focus-visible:ring-2 has-focus-visible:ring-ring [&_svg]:size-4"
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={option.value === value}
            onChange={() => onValueChange(option.value)}
            className="absolute inset-0 cursor-pointer opacity-0"
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}
