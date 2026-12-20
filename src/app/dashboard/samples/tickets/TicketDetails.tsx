"use client";

import { useState } from "react";
import { MessageSquare } from "lucide-react";
import { toast } from "sonner";
import {
  Button,
  DescriptionList,
  DetailPanel,
  FormField,
  NativeSelect,
  NativeSelectOption,
  Textarea,
  Timeline,
} from "@/components/ui";
import { agents, statuses, statusKeys, type Ticket, type TicketStatus } from "./data";
import { Priority, TimeLeft } from "./TicketParts";

interface TicketDetailsProps {
  ticket: Ticket;
  onChange: (changes: Partial<Ticket>) => void;
  onClose: () => void;
}

export function TicketDetails({ ticket, onChange, onClose }: TicketDetailsProps) {
  const [reply, setReply] = useState("");

  function send() {
    onChange({
      status: "waiting",
      messages: [
        ...ticket.messages,
        { id: crypto.randomUUID(), from: "You", time: "Just now", text: reply.trim() },
      ],
    });
    setReply("");
    toast.success("Reply sent");
  }

  return (
    <DetailPanel
      title={ticket.subject}
      description={`${ticket.id} from ${ticket.customer}`}
      onClose={onClose}
    >
      <DescriptionList
        items={[
          { label: "Priority", value: <Priority level={ticket.priority} /> },
          { label: "First reply", value: <TimeLeft ticket={ticket} /> },
        ]}
      />
      <div className="grid grid-cols-2 gap-3">
        <FormField id="ticket-status" label="Status">
          <NativeSelect
            id="ticket-status"
            className="w-full"
            value={ticket.status}
            onChange={(event) => onChange({ status: event.target.value as TicketStatus })}
          >
            {statusKeys.map((key) => (
              <NativeSelectOption key={key} value={key}>
                {statuses[key].label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </FormField>
        <FormField id="ticket-owner" label="Owner">
          <NativeSelect
            id="ticket-owner"
            className="w-full"
            value={ticket.owner}
            onChange={(event) => onChange({ owner: event.target.value })}
          >
            {agents.map((agent) => (
              <NativeSelectOption key={agent}>{agent}</NativeSelectOption>
            ))}
          </NativeSelect>
        </FormField>
      </div>
      <Timeline
        items={ticket.messages.map((message) => ({
          id: message.id,
          icon: MessageSquare,
          title: <span className="font-medium">{message.from}</span>,
          time: message.time,
          body: message.text,
        }))}
      />
      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (reply.trim()) send();
        }}
      >
        <Textarea
          aria-label="Reply"
          placeholder={`Reply to ${ticket.customer}`}
          value={reply}
          onChange={(event) => setReply(event.target.value)}
        />
        <Button type="submit" disabled={!reply.trim()}>
          Send reply
        </Button>
      </form>
    </DetailPanel>
  );
}
