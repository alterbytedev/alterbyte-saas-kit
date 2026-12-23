"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useToday } from "@/hooks/use-today";
import { addDays, addMonths, formatLongDay, formatMonth, getWeeks, isSameMonth, startOfMonth, weekday, WEEKDAYS, type Day } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export interface CalendarLimits {
  min?: Day;
  max?: Day;
  /** Such as weekends or days that are full. */
  isDisabled?: (day: Day) => boolean;
}

interface CalendarProps extends CalendarLimits {
  /** The same day twice for one day. */
  from?: Day;
  to?: Day;
  onSelect: (day: Day) => void;
  autoFocus?: boolean;
}

/** One month to pick a day from. Mostly through `DatePicker` and `DateRangePicker`. */
export function Calendar({ from, to, onSelect, min, max, isDisabled, autoFocus = false }: CalendarProps) {
  const today = useToday();
  // The one day that Tab reaches. Arrow keys go to the others.
  const [moved, setMoved] = useState<Day>();
  const focused = moved ?? from ?? today ?? "2000-01-01";
  const takeFocus = useRef(autoFocus);
  const table = useRef<HTMLTableElement>(null);

  useEffect(() => {
    if (!takeFocus.current) return;
    takeFocus.current = false;
    table.current?.querySelector<HTMLElement>("[tabindex='0']")?.focus();
  }, [focused]);

  const blocked = (day: Day) => Boolean((min && day < min) || (max && day > max) || isDisabled?.(day));

  function onKeyDown(event: KeyboardEvent) {
    const moves: Record<string, () => Day> = {
      ArrowLeft: () => addDays(focused, -1),
      ArrowRight: () => addDays(focused, 1),
      ArrowUp: () => addDays(focused, -7),
      ArrowDown: () => addDays(focused, 7),
      Home: () => addDays(focused, -weekday(focused)),
      End: () => addDays(focused, 6 - weekday(focused)),
      PageUp: () => addMonths(focused, -1),
      PageDown: () => addMonths(focused, 1),
    };
    const next = moves[event.key]?.();
    if (!next) return;
    event.preventDefault();
    takeFocus.current = true;
    setMoved(next);
  }

  const month = startOfMonth(focused);
  return (
    <div className="w-63 pointer-coarse:w-73">
      <div className="mb-1 flex items-center justify-between">
        <Button variant="ghost" size="icon" aria-label="Previous month" onClick={() => setMoved(addMonths(focused, -1))}><ChevronLeft /></Button>
        <p className="font-medium" aria-live="polite">{formatMonth(month)}</p>
        <Button variant="ghost" size="icon" aria-label="Next month" onClick={() => setMoved(addMonths(focused, 1))}><ChevronRight /></Button>
      </div>
      <table ref={table} role="grid" aria-label={formatMonth(month)} onKeyDown={onKeyDown} className="w-full border-collapse">
        <thead>
          <tr>{WEEKDAYS.map((name) => <th key={name} scope="col" className="h-8 w-1/7 text-xs font-normal text-muted-foreground">{name}</th>)}</tr>
        </thead>
        <tbody>
          {getWeeks(month).map((week) => (
            <tr key={week[0]}>
              {week.map((day) => {
                const isEnd = day === from || day === to;
                const isBetween = Boolean(from && to && day > from && day < to);
                return (
                  <td
                    key={day}
                    role="gridcell"
                    aria-selected={isEnd || isBetween}
                    className={cn("p-0", isBetween && "bg-primary-soft", from !== to && to && day === from && "rounded-l-md bg-primary-soft", from !== to && from && day === to && "rounded-r-md bg-primary-soft")}
                  >
                    <button
                      type="button"
                      tabIndex={day === focused ? 0 : -1}
                      // Not `disabled`: the arrow keys have to be able to pass over it.
                      aria-disabled={blocked(day) || undefined}
                      aria-label={formatLongDay(day)}
                      aria-current={day === today ? "date" : undefined}
                      onClick={() => {
                        if (blocked(day)) return;
                        setMoved(day);
                        onSelect(day);
                      }}
                      className={cn(
                        "flex h-9 w-full cursor-pointer items-center justify-center rounded-md tabular-nums outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring aria-disabled:cursor-not-allowed aria-disabled:text-muted-foreground/50 aria-disabled:line-through aria-disabled:hover:bg-transparent pointer-coarse:h-10",
                        !isSameMonth(day, month) && "text-muted-foreground",
                        day === today && "font-semibold text-primary",
                        isEnd && "bg-primary font-medium text-primary-foreground hover:bg-primary/90"
                      )}
                    >
                      {Number(day.slice(8))}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
