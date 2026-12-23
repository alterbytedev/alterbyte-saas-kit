"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useToday } from "@/hooks/use-today";
import { addMonths, formatLongDay, formatMonth, getWeeks, isSameMonth, startOfMonth, WEEKDAYS, type Day } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export interface CalendarEvent {
  id: string;
  title: string;
  start: Day;
  /** Last day, for something that takes longer than one. */
  end?: Day;
  /** Already formatted: "09:30". */
  time?: string;
  tone?: keyof typeof tones;
}

const tones = {
  primary: "border-primary bg-primary-soft",
  success: "border-success bg-success/10",
  warning: "border-warning bg-warning/10",
  destructive: "border-destructive bg-destructive/10",
  neutral: "border-muted-foreground bg-accent",
};

interface MonthCalendarProps {
  events: CalendarEvent[];
  onSelectEvent?: (event: CalendarEvent) => void;
  /** Also for "2 more" on a full day. */
  onSelectDay?: (day: Day) => void;
  /** Opens with the month of this day instead of today. */
  defaultDay?: Day;
}

const PER_DAY = 3;

/** Appointments, deadlines and absences by month. On a phone the same as a list by day. */
export function MonthCalendar({ events, onSelectEvent, onSelectDay, defaultDay }: MonthCalendarProps) {
  const today = useToday();
  const [chosen, setChosen] = useState<Day | undefined>(defaultDay && startOfMonth(defaultDay));
  const month = chosen ?? (today && startOfMonth(today));
  // The server does not know the day where the person is.
  if (!month) return <div className="h-128" />;

  const weeks = getWeeks(month);
  const on = (day: Day) =>
    events
      .filter(({ start, end = start }) => start <= day && day <= end)
      .sort((a, b) => a.start.localeCompare(b.start) || (a.time ?? "").localeCompare(b.time ?? ""));

  const entry = (event: CalendarEvent, day: Day) => (
    <button
      key={event.id}
      type="button"
      onClick={() => onSelectEvent?.(event)}
      className={cn(
        "block w-full cursor-pointer truncate rounded-sm border-l-3 px-1.5 py-0.5 text-left text-xs outline-none hover:brightness-95 focus-visible:ring-2 focus-visible:ring-ring max-sm:py-2 max-sm:text-sm",
        tones[event.tone ?? "primary"]
      )}
    >
      {event.time && day === event.start && <span className="text-muted-foreground tabular-nums">{event.time} </span>}
      {event.title}
    </button>
  );
  const busy = weeks.flat().filter((day) => isSameMonth(day, month) && on(day).length > 0);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1">
        <h2 className="mr-auto text-base font-semibold" aria-live="polite">{formatMonth(month)}</h2>
        <Button variant="outline" onClick={() => setChosen(undefined)}>Today</Button>
        <Button variant="ghost" size="icon" aria-label="Previous month" onClick={() => setChosen(addMonths(month, -1))}><ChevronLeft /></Button>
        <Button variant="ghost" size="icon" aria-label="Next month" onClick={() => setChosen(addMonths(month, 1))}><ChevronRight /></Button>
      </div>

      <table className="w-full table-fixed border-collapse rounded-lg max-sm:hidden">
        <thead>
          <tr>{WEEKDAYS.map((name) => <th key={name} scope="col" className="border border-border bg-muted py-1.5 text-xs font-medium text-muted-foreground">{name}</th>)}</tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]}>
              {week.map((day) => {
                const all = on(day);
                const shown = all.length > PER_DAY ? all.slice(0, PER_DAY - 1) : all;
                const number = (
                  <span className={cn("inline-flex size-6 items-center justify-center rounded-full text-xs tabular-nums", day === today && "bg-primary font-semibold text-primary-foreground")}>
                    {Number(day.slice(8))}
                  </span>
                );
                return (
                  <td key={day} className={cn("h-26 border border-border p-1 align-top", !isSameMonth(day, month) && "bg-muted/60 text-muted-foreground")}>
                    {onSelectDay ? (
                      <button type="button" aria-label={formatLongDay(day)} onClick={() => onSelectDay(day)} className="cursor-pointer rounded-full outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
                        {number}
                      </button>
                    ) : (
                      number
                    )}
                    <div className="space-y-0.5">
                      {shown.map((event) => entry(event, day))}
                      {all.length > shown.length && (
                        <button type="button" onClick={() => onSelectDay?.(day)} className="cursor-pointer rounded-sm px-1.5 text-xs text-muted-foreground outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                          {all.length - shown.length} more
                        </button>
                      )}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="space-y-4 sm:hidden">
        {busy.map((day) => (
          <li key={day}>
            <h3 className={cn("mb-1 font-medium", day === today && "text-primary")}>{formatLongDay(day)}</h3>
            <div className="space-y-1">{on(day).map((event) => entry(event, day))}</div>
          </li>
        ))}
        {busy.length === 0 && <li className="py-8 text-center text-muted-foreground">Nothing in this month.</li>}
      </ul>
    </div>
  );
}
