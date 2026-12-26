"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

/** Stars from 1 to `max`. Each star is a radio button, so arrow keys and a form both work as usual. */
export function StarRating({
  name,
  label,
  defaultValue,
  max = 5,
  disabled,
}: {
  name: string;
  /** What is rated, for a screen reader */
  label: string;
  defaultValue?: number;
  max?: number;
  disabled?: boolean;
}) {
  const [chosen, setChosen] = useState(defaultValue ?? 0);
  return (
    <fieldset disabled={disabled} className="inline-flex flex-col gap-1">
      <legend className="mb-1 text-sm font-medium">{label}</legend>
      <div className="flex gap-1">
        {Array.from({ length: max }, (_, index) => index + 1).map((value) => (
          <label
            key={value}
            className="relative cursor-pointer rounded-sm p-1 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:disabled]:cursor-not-allowed"
          >
            <input
              type="radio"
              name={name}
              value={value}
              defaultChecked={value === defaultValue}
              onChange={() => setChosen(value)}
              className="peer sr-only"
            />
            <Star aria-hidden className={cn("size-6", value <= chosen ? "fill-amber-400 text-amber-400" : "text-muted-foreground")} />
            <span className="sr-only">
              {value} of {max} stars
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
