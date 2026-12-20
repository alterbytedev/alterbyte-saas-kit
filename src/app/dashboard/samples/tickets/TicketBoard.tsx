"use client";

import { cn } from "@/lib/utils";
import { statuses, statusKeys, type Ticket } from "./data";
import { Priority, TimeLeft } from "./TicketParts";

interface TicketBoardProps {
  tickets: Ticket[];
  selectedId?: string;
  onSelect: (id: string) => void;
}

/** One column per status. Change the status in the details to move a ticket. */
export function TicketBoard({ tickets, selectedId, onSelect }: TicketBoardProps) {
  return (
    <div className="overflow-x-auto pb-2">
      <div className="grid min-w-240 grid-cols-4 gap-3">
        {statusKeys.map((key) => {
          const column = tickets.filter((ticket) => ticket.status === key);
          return (
            <section key={key} className="rounded-lg bg-muted p-2">
              <h2 className="flex justify-between px-1 pb-2 font-medium">
                {statuses[key].label}
                <span className="text-muted-foreground tabular-nums">{column.length}</span>
              </h2>
              <ul className="space-y-2">
                {column.map((ticket) => (
                  <li key={ticket.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(ticket.id)}
                      className={cn(
                        "w-full cursor-pointer space-y-1 rounded-md border border-border bg-background px-3 py-2 text-left outline-none hover:border-input focus-visible:ring-2 focus-visible:ring-ring",
                        ticket.id === selectedId && "border-primary"
                      )}
                    >
                      <span className="block font-medium text-pretty">{ticket.subject}</span>
                      <span className="block text-muted-foreground">{ticket.customer}</span>
                      <span className="flex justify-between gap-2 text-xs">
                        <Priority level={ticket.priority} />
                        <TimeLeft ticket={ticket} />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
