"use client";

import { useRef, type ComponentProps, type RefObject } from "react";
import { Combobox as ComboboxPrimitive } from "@base-ui/react/combobox";
import { Check, ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePopupContainer } from "./popup-container";

export interface ComboboxOption {
  value: string;
  label: string;
}

/** What `FormField` hands to its control. */
type FieldProps = Pick<
  ComponentProps<"input">,
  "id" | "aria-invalid" | "aria-describedby" | "aria-required"
>;

interface SharedProps extends FieldProps {
  /** Sends the value with the form around it. */
  name?: string;
  options: ComboboxOption[];
  placeholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
}

const fieldClass =
  "flex min-h-8 w-full min-w-0 items-center rounded-md border border-input focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30 has-disabled:opacity-50 has-aria-invalid:border-destructive pointer-coarse:min-h-10";
const inputClass =
  "h-7 min-w-20 flex-1 bg-transparent px-2.5 text-base outline-none placeholder:text-muted-foreground md:text-sm";

/** `anchor` is the whole field, so the list lines up with it. */
function Options({ emptyMessage, anchor }: { emptyMessage: string; anchor: RefObject<HTMLDivElement | null> }) {
  const container = usePopupContainer();
  return (
    <ComboboxPrimitive.Portal container={container}>
      <ComboboxPrimitive.Positioner anchor={anchor} sideOffset={4} align="start" className="z-50 outline-none">
        <ComboboxPrimitive.Popup className="max-h-[min(18rem,var(--available-height))] w-(--anchor-width) min-w-40 overflow-y-auto overscroll-contain rounded-lg border border-border bg-popover p-1 text-sm text-popover-foreground shadow-md">
          <ComboboxPrimitive.Empty>
            <p className="px-2 py-1.5 text-muted-foreground">{emptyMessage}</p>
          </ComboboxPrimitive.Empty>
          <ComboboxPrimitive.List>
            {(option: ComboboxOption) => (
              <ComboboxPrimitive.Item
                key={option.value}
                value={option}
                className="flex cursor-default items-center justify-between gap-2 rounded-md px-2 py-1.5 outline-none select-none data-highlighted:bg-accent pointer-coarse:py-2.5"
              >
                {option.label}
                <ComboboxPrimitive.ItemIndicator>
                  <Check className="size-4 text-primary" aria-hidden="true" />
                </ComboboxPrimitive.ItemIndicator>
              </ComboboxPrimitive.Item>
            )}
          </ComboboxPrimitive.List>
        </ComboboxPrimitive.Popup>
      </ComboboxPrimitive.Positioner>
    </ComboboxPrimitive.Portal>
  );
}

/** Choice of one from a long list, with typing to search. Up to about ten options: `NativeSelect`. */
export function Combobox({
  name,
  options,
  value,
  onValueChange,
  placeholder,
  emptyMessage = "Nothing found.",
  disabled,
  ...field
}: SharedProps & { value: string | null; onValueChange: (value: string | null) => void }) {
  const box = useRef<HTMLDivElement>(null);
  return (
    <ComboboxPrimitive.Root
      name={name}
      items={options}
      value={options.find((option) => option.value === value) ?? null}
      onValueChange={(option: ComboboxOption | null) => onValueChange(option?.value ?? null)}
      isItemEqualToValue={(a: ComboboxOption, b: ComboboxOption) => a.value === b.value}
      disabled={disabled}
    >
      <div ref={box} className={fieldClass}>
        <ComboboxPrimitive.Input {...field} placeholder={placeholder} className={inputClass} />
        <ComboboxPrimitive.Trigger
          aria-label="Show options"
          className="flex w-8 shrink-0 cursor-pointer items-center justify-center self-stretch text-muted-foreground"
        >
          <ChevronDown className="size-4" aria-hidden="true" />
        </ComboboxPrimitive.Trigger>
      </div>
      <Options emptyMessage={emptyMessage} anchor={box} />
    </ComboboxPrimitive.Root>
  );
}

/** Choice of several from a list, shown as chips in the field. */
export function MultiCombobox({
  name,
  options,
  value,
  onValueChange,
  placeholder,
  emptyMessage = "Nothing found.",
  disabled,
  ...field
}: SharedProps & { value: string[]; onValueChange: (value: string[]) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const selected = options.filter((option) => value.includes(option.value));
  return (
    <ComboboxPrimitive.Root
      name={name}
      multiple
      items={options}
      value={selected}
      onValueChange={(next: ComboboxOption[]) => onValueChange(next.map((option) => option.value))}
      isItemEqualToValue={(a: ComboboxOption, b: ComboboxOption) => a.value === b.value}
      disabled={disabled}
    >
      <ComboboxPrimitive.Chips ref={box} className={cn(fieldClass, "flex-wrap gap-1 p-0.5")}>
        {selected.map((option) => (
          <ComboboxPrimitive.Chip
            key={option.value}
            aria-label={option.label}
            className="inline-flex h-6 items-center rounded-sm bg-accent pl-2 text-xs font-medium outline-none focus:bg-primary-soft pointer-coarse:h-8"
          >
            {option.label}
            <ComboboxPrimitive.ChipRemove
              aria-label={`Remove ${option.label}`}
              className="inline-flex h-full w-6 cursor-pointer items-center justify-center text-muted-foreground hover:text-foreground pointer-coarse:w-8"
            >
              <X className="size-3" aria-hidden="true" />
            </ComboboxPrimitive.ChipRemove>
          </ComboboxPrimitive.Chip>
        ))}
        <ComboboxPrimitive.Input
          {...field}
          placeholder={selected.length ? undefined : placeholder}
          className={inputClass}
        />
      </ComboboxPrimitive.Chips>
      <Options emptyMessage={emptyMessage} anchor={box} />
    </ComboboxPrimitive.Root>
  );
}
