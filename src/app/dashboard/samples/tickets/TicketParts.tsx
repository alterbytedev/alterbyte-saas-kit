import { Status } from "@/components/ui";
import { cn } from "@/lib/utils";
import { priorities, statuses, type Ticket } from "./data";

export function TicketStatusLabel({ ticket }: { ticket: Ticket }) {
  const { label, tone } = statuses[ticket.status];
  return <Status tone={tone}>{label}</Status>;
}

/** Bars plus a word, so urgency does not depend on colour. */
export function Priority({ level }: { level: Ticket["priority"] }) {
  return (
    <span className="inline-flex items-center gap-1.5 align-top whitespace-nowrap">
      <span className="flex h-3 items-end gap-0.5" aria-hidden="true">
        {[3, 2, 1].map((bar) => (
          <span
            key={bar}
            className={cn(
              "w-1 rounded-xs",
              { 3: "h-1", 2: "h-2", 1: "h-3" }[bar],
              bar >= level
                ? level === 1 ? "bg-destructive" : "bg-foreground"
                : "bg-border"
            )}
          />
        ))}
      </span>
      {priorities[level]}
    </span>
  );
}

export function TimeLeft({ ticket }: { ticket: Ticket }) {
  if (ticket.status === "solved") return <span className="text-muted-foreground">Answered</span>;
  const late = ticket.hoursLeft < 0;
  return (
    <span className={cn("tabular-nums", late && "font-medium text-destructive")}>
      {late ? `${-ticket.hoursLeft}h late` : `${ticket.hoursLeft}h left`}
    </span>
  );
}
