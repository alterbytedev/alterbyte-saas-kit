"use client";

import { useContext, useEffect, useEffectEvent, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { CalendarDays, X } from "lucide-react";
import { useToday } from "@/hooks/use-today";
import { addDays, endOfMonth, addMonths, startOfMonth, weekday, type Day } from "@/lib/dates";
import { cn, formatDate } from "@/lib/utils";
import { Button } from "./button";
import { Calendar, type CalendarLimits } from "./calendar";
import { FormContext } from "./form-field";
import { usePopupContainer } from "./popup-container";

/** What `FormField` hands to its control. */
type FieldProps = Pick<ComponentProps<"button">, "id" | "aria-invalid" | "aria-describedby"> & { "aria-required"?: boolean; "aria-label"?: string };

interface FieldBoxProps extends FieldProps {
  text?: string;
  placeholder: string;
  disabled?: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onClear?: () => void;
  children: ReactNode;
}

/** The field that opens the calendar. A button, so a phone does not open its keyboard. */
function DateField({ text, placeholder, disabled, open, onOpenChange, onClear, children, ...field }: FieldBoxProps) {
  const container = usePopupContainer();
  return (
    <PopoverPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <div className="relative">
        <PopoverPrimitive.Trigger
          {...field}
          role="combobox"
          aria-haspopup="dialog"
          disabled={disabled}
          className="flex h-8 w-full min-w-0 cursor-pointer items-center gap-2 rounded-md border border-input bg-transparent px-2.5 text-left text-base outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive md:text-sm pointer-coarse:h-10"
        >
          <CalendarDays className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className={cn("truncate pr-6", !text && "text-muted-foreground")}>{text ?? placeholder}</span>
        </PopoverPrimitive.Trigger>
        {onClear && text && !disabled && (
          <Button variant="ghost" size="icon-xs" aria-label="Clear the date" onClick={onClear} className="absolute top-1/2 right-1 -translate-y-1/2 active:-translate-y-1/2">
            <X />
          </Button>
        )}
      </div>
      <PopoverPrimitive.Portal container={container}>
        <PopoverPrimitive.Positioner side="bottom" align="start" sideOffset={4} collisionPadding={8} className="z-50">
          <PopoverPrimitive.Popup
            aria-label={placeholder}
            className="max-w-(--available-width) overflow-auto rounded-lg border border-border bg-popover p-3 text-sm text-popover-foreground shadow-md outline-none"
          >
            {children}
          </PopoverPrimitive.Popup>
        </PopoverPrimitive.Positioner>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

/** Takes an error away as soon as the field is right, as typing does in other fields. */
function useRecheck(value: string) {
  const recheck = useContext(FormContext)?.recheck;
  const known = useRef(value);
  useEffect(() => {
    if (known.current === value) return;
    known.current = value;
    recheck?.();
  }, [value, recheck]);
}

interface DatePickerProps extends FieldProps, CalendarLimits {
  /** Sends the day with the form around it, as "2027-01-31". */
  name?: string;
  value?: Day | null;
  defaultValue?: Day;
  onValueChange?: (day: Day | null) => void;
  placeholder?: string;
  disabled?: boolean;
}

/** One day. For a birthday or another date far away, `Input type="date"` is quicker: people can type it. */
export function DatePicker({ name, value, defaultValue, onValueChange, placeholder = "Choose a date", disabled, min, max, isDisabled, ...field }: DatePickerProps) {
  const [own, setOwn] = useState(defaultValue ?? null);
  const [open, setOpen] = useState(false);
  const day = value === undefined ? own : value;
  const hidden = useRef<HTMLInputElement>(null);
  const reset = useEffectEvent(() => setOwn(defaultValue ?? null));
  useEffect(() => {
    const form = hidden.current?.form;
    // `Form` stops the reset after an error, but maybe only after this listener.
    const onReset = (event: Event) => queueMicrotask(() => !event.defaultPrevented && reset());
    form?.addEventListener("reset", onReset);
    return () => form?.removeEventListener("reset", onReset);
  }, []);
  useRecheck(day ?? "");

  function choose(next: Day | null) {
    setOwn(next);
    onValueChange?.(next);
    setOpen(false);
  }

  return (
    <>
      <DateField
        {...field}
        text={day ? formatDate(day) : undefined}
        placeholder={placeholder}
        disabled={disabled}
        open={open}
        onOpenChange={setOpen}
        onClear={field["aria-required"] ? undefined : () => choose(null)}
      >
        <Calendar autoFocus from={day ?? undefined} to={day ?? undefined} onSelect={choose} min={min} max={max} isDisabled={isDisabled} />
      </DateField>
      {name && <input ref={hidden} type="hidden" name={name} value={day ?? ""} disabled={disabled} />}
    </>
  );
}

export interface DayRange {
  from: Day;
  to: Day;
}

const presets: { label: string; get: (today: Day) => DayRange }[] = [
  { label: "Today", get: (today) => ({ from: today, to: today }) },
  { label: "This week", get: (today) => ({ from: addDays(today, -weekday(today)), to: addDays(today, 6 - weekday(today)) }) },
  { label: "Last 7 days", get: (today) => ({ from: addDays(today, -6), to: today }) },
  { label: "Last 30 days", get: (today) => ({ from: addDays(today, -29), to: today }) },
  { label: "This month", get: (today) => ({ from: startOfMonth(today), to: endOfMonth(today) }) },
  { label: "Last month", get: (today) => ({ from: startOfMonth(addMonths(today, -1)), to: endOfMonth(addMonths(today, -1)) }) },
];

interface DateRangePickerProps extends FieldProps, CalendarLimits {
  value: DayRange | null;
  onValueChange: (range: DayRange | null) => void;
  /** Sends both days with the form around it. */
  names?: { from: string; to: string };
  placeholder?: string;
  disabled?: boolean;
  /** Turn off for a period in the future, such as a holiday. */
  hasPresets?: boolean;
}

/** A period: select its first and its last day, or a ready-made one. */
export function DateRangePicker({ value, onValueChange, names, placeholder = "Choose a period", disabled, hasPresets = true, min, max, isDisabled, ...field }: DateRangePickerProps) {
  const today = useToday();
  const [open, setOpen] = useState(false);
  /** The first day, while the second is still to come. */
  const [first, setFirst] = useState<Day>();
  useRecheck(value ? `${value.from} ${value.to}` : "");

  function choose(range: DayRange | null) {
    onValueChange(range);
    setFirst(undefined);
    setOpen(false);
  }

  return (
    <>
      <DateField
        {...field}
        text={value ? (value.from === value.to ? formatDate(value.from) : `${formatDate(value.from)} – ${formatDate(value.to)}`) : undefined}
        placeholder={placeholder}
        disabled={disabled}
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          setFirst(undefined);
        }}
        onClear={() => choose(null)}
      >
        <div className="flex gap-3 max-sm:flex-col">
          {hasPresets && today && (
            <ul aria-label="Ready-made periods" className="flex shrink-0 gap-1 sm:flex-col sm:border-r sm:border-border sm:pr-3 max-sm:max-w-73 max-sm:flex-wrap">
              {presets.map(({ label, get }) => (
                <li key={label}>
                  <Button variant="ghost" size="sm" className="w-full justify-start" onClick={() => choose(get(today))}>{label}</Button>
                </li>
              ))}
            </ul>
          )}
          <div>
            <Calendar
              autoFocus
              from={first ?? value?.from}
              to={first ?? value?.to}
              onSelect={(day) => {
                if (!first) setFirst(day);
                else choose(day < first ? { from: day, to: first } : { from: first, to: day });
              }}
              min={min}
              max={max}
              isDisabled={isDisabled}
            />
            <p className="pt-2 text-xs text-muted-foreground" aria-live="polite">{first ? "Now select the last day." : "Select the first day."}</p>
          </div>
        </div>
      </DateField>
      {names && (
        <>
          <input type="hidden" name={names.from} value={value?.from ?? ""} disabled={disabled} />
          <input type="hidden" name={names.to} value={value?.to ?? ""} disabled={disabled} />
        </>
      )}
    </>
  );
}
