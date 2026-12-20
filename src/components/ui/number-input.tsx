"use client";

import type { ComponentProps } from "react";
import { NumberField } from "@base-ui/react/number-field";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/lib/button-variants";
import { Input } from "./input";
import { InputGroup } from "./input-group";

interface NumberInputProps
  extends Pick<ComponentProps<"input">, "aria-invalid" | "aria-describedby" | "aria-required"> {
  id?: string;
  name?: string;
  value?: number | null;
  defaultValue?: number;
  onValueChange?: (value: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
}

const stepClass = cn(buttonVariants({ variant: "ghost", size: "icon" }), "h-full rounded-none");

/** Small amount with buttons to step it up and down. For large amounts use `Input` with `inputMode="numeric"`. */
export function NumberInput({
  "aria-invalid": invalid,
  "aria-describedby": describedBy,
  "aria-required": required,
  ...props
}: NumberInputProps) {
  return (
    <NumberField.Root {...props} locale="en-GB" className="w-36">
      <NumberField.Group render={<InputGroup />}>
        <NumberField.Decrement aria-label="Decrease" className={stepClass}>
          <Minus />
        </NumberField.Decrement>
        <NumberField.Input
          aria-invalid={invalid}
          aria-describedby={describedBy}
          aria-required={required}
          render={<Input className="text-center tabular-nums" />}
        />
        <NumberField.Increment aria-label="Increase" className={stepClass}>
          <Plus />
        </NumberField.Increment>
      </NumberField.Group>
    </NumberField.Root>
  );
}
