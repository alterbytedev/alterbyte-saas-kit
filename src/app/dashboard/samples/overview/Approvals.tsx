"use client";

import { useState } from "react";
import { Check, CircleCheck, X } from "lucide-react";
import { toast } from "sonner";
import { ContentSection } from "@/components/layout/ContentSection";
import { Button, ButtonGroup, EmptyState, ListGroup, ListGroupItem } from "@/components/ui";
import { approvals } from "./data";

/** Requests that wait for a yes or a no. */
export function Approvals() {
  const [open, setOpen] = useState(approvals);

  function decide(id: string, answer: string) {
    setOpen((prev) => prev.filter((request) => request.id !== id));
    // Back in its old place, and only this one.
    const undo = () => setOpen((prev) => approvals.filter((request) => request.id === id || prev.includes(request)));
    toast.success(`Request ${answer}`, { action: { label: "Undo", onClick: undo } });
  }

  return (
    <ContentSection title="Waiting for you" action={<span className="text-muted-foreground tabular-nums">{open.length} open</span>}>
      {open.length === 0 ? (
        <EmptyState icon={CircleCheck} title="All done" description="New requests appear here." />
      ) : (
        <ListGroup>
          {open.map(({ id, title, detail }) => (
            <ListGroupItem
              key={id}
              title={title}
              description={detail}
              end={
                <ButtonGroup label={title}>
                  <Button variant="outline" size="icon" aria-label={`Approve: ${title}`} title="Approve" onClick={() => decide(id, "approved")}>
                    <Check />
                  </Button>
                  <Button variant="outline" size="icon" aria-label={`Decline: ${title}`} title="Decline" onClick={() => decide(id, "declined")}>
                    <X />
                  </Button>
                </ButtonGroup>
              }
            />
          ))}
        </ListGroup>
      )}
    </ContentSection>
  );
}
