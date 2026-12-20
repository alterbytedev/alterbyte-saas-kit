"use client";

import { useState } from "react";
import {
  DataTable,
  StatGroup,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  type DataTableColumn,
} from "@/components/ui";
import {
  agents,
  initialTickets,
  priorities,
  statuses,
  statusKeys,
  type Ticket,
} from "./data";
import { TicketBoard } from "./TicketBoard";
import { TicketDetails } from "./TicketDetails";
import { Priority, TicketStatusLabel, TimeLeft } from "./TicketParts";

const columns: DataTableColumn<Ticket>[] = [
  {
    key: "subject",
    header: "Subject",
    mobile: "title",
    sortValue: (ticket) => ticket.subject,
    cell: (ticket) => ticket.subject,
  },
  {
    key: "customer",
    header: "Customer",
    className: "text-muted-foreground",
    mobile: "subtitle",
    sortValue: (ticket) => ticket.customer,
    cell: (ticket) => ticket.customer,
  },
  {
    key: "priority",
    header: "Priority",
    mobile: "end",
    sortValue: (ticket) => ticket.priority,
    cell: (ticket) => <Priority level={ticket.priority} />,
  },
  {
    key: "status",
    header: "Status",
    cell: (ticket) => <TicketStatusLabel ticket={ticket} />,
  },
  { key: "owner", header: "Owner", cell: (ticket) => ticket.owner },
  {
    key: "due",
    header: "First reply",
    mobile: "end-subtitle",
    sortValue: (ticket) => (ticket.status === "solved" ? Infinity : ticket.hoursLeft),
    cell: (ticket) => <TimeLeft ticket={ticket} />,
  },
];

const asOptions = (values: readonly string[]) =>
  values.map((value) => ({ value, label: value }));

export function TicketDesk() {
  const [tickets, setTickets] = useState(initialTickets);
  const [selectedId, setSelectedId] = useState<string>();
  const selected = tickets.find((ticket) => ticket.id === selectedId);
  const open = tickets.filter((ticket) => ticket.status !== "solved");

  return (
    <div className="space-y-4">
      <StatGroup
        items={[
          { label: "Open", value: open.length },
          { label: "Unassigned", value: open.filter((t) => t.owner === agents[0]).length },
          { label: "Late", value: open.filter((t) => t.hoursLeft < 0).length },
          { label: "Solved", value: tickets.length - open.length },
        ]}
      />
      <div className="flex items-start gap-5">
        <Tabs defaultValue="list" className="min-w-0 flex-1">
          <TabsList>
            <TabsTrigger value="list">List</TabsTrigger>
            <TabsTrigger value="board">Board</TabsTrigger>
          </TabsList>
          <TabsContent value="list">
            <DataTable
              columns={columns}
              data={tickets}
              getRowId={(ticket) => ticket.id}
              searchText={(ticket) => `${ticket.id} ${ticket.subject} ${ticket.customer}`}
              searchPlaceholder="Search tickets"
              filters={[
                {
                  key: "status",
                  label: "Status",
                  value: (ticket) => ticket.status,
                  options: statusKeys.map((value) => ({ value, label: statuses[value].label })),
                },
                {
                  key: "priority",
                  label: "Priority",
                  value: (ticket) => priorities[ticket.priority],
                  options: asOptions(Object.values(priorities)),
                },
                {
                  key: "owner",
                  label: "Owner",
                  value: (ticket) => ticket.owner,
                  options: asOptions(agents),
                },
              ]}
              onRowSelect={(ticket) => setSelectedId(ticket.id)}
              selectedId={selectedId}
            />
          </TabsContent>
          <TabsContent value="board" className="min-w-0">
            <TicketBoard tickets={tickets} selectedId={selectedId} onSelect={setSelectedId} />
          </TabsContent>
        </Tabs>
        {selected && (
          <TicketDetails
            key={selected.id}
            ticket={selected}
            onClose={() => setSelectedId(undefined)}
            onChange={(changes) =>
              setTickets((prev) =>
                prev.map((ticket) =>
                  ticket.id === selected.id ? { ...ticket, ...changes } : ticket
                )
              )
            }
          />
        )}
      </div>
    </div>
  );
}
