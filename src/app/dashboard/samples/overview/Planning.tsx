"use client";

import { CalendarClock } from "lucide-react";
import { ContentSection } from "@/components/layout/ContentSection";
import { ListGroup, ListGroupItem, MonthCalendar } from "@/components/ui";
import { useToday } from "@/hooks/use-today";
import { addDays } from "@/lib/dates";
import { plans } from "./data";

function getWhen(day: number) {
  if (day === 0) return "Today";
  return day === 1 ? "Tomorrow" : `In ${day} days`;
}

const next = plans.filter(({ day }) => day >= 0);

/** The month, with what comes next beside it. */
export function Planning() {
  const today = useToday();
  const events = today
    ? plans.map(({ id, title, day, tone, ...plan }) => ({
        id,
        title,
        tone,
        time: "time" in plan ? plan.time : undefined,
        start: addDays(today, day),
        end: addDays(today, day + ("days" in plan ? plan.days - 1 : 0)),
      }))
    : [];

  return (
    <div className="grid gap-6 xl:grid-cols-[3fr_1fr]">
      <MonthCalendar events={events} />
      <ContentSection title="Coming up">
        <ListGroup>
          {next.map(({ id, title, day, ...plan }) => (
            <ListGroupItem
              key={id}
              icon={CalendarClock}
              title={title}
              description={"time" in plan ? `${getWhen(day)}, ${plan.time}` : getWhen(day)}
            />
          ))}
        </ListGroup>
      </ContentSection>
    </div>
  );
}
