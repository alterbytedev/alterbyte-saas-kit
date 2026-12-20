"use client";

import { useState } from "react";
import { Check, Paperclip, Send } from "lucide-react";
import { toast } from "sonner";
import { ContentSection } from "@/components/layout/ContentSection";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  Button,
  FormField,
  Modal,
  ModalActions,
  Status,
  Stepper,
  Textarea,
  Timeline,
  type TimelineItem,
} from "@/components/ui";

const approvals = [
  { label: "Requested", description: "Hannah Vogel, 15 Dec" },
  { label: "Team lead", description: "Dimas Ardi, 16 Dec" },
  { label: "Finance", description: "Waiting for you" },
  { label: "Ordered" },
];

const history: TimelineItem[] = [
  { id: "3", icon: Check, title: "Dimas Ardi approved the request", time: "16 Dec, 14:20", body: "Matches the plan for the new lab." },
  { id: "2", icon: Paperclip, title: "Hannah Vogel added quote-4471.pdf", time: "15 Dec, 10:05" },
  { id: "1", icon: Send, title: "Hannah Vogel sent the request", time: "15 Dec, 09:58" },
];

type Decision = "approved" | "rejected";

/** Header, approval steps and history: the parts that change with the decision. */
export function RecordActions({ children }: { children: React.ReactNode }) {
  const [decision, setDecision] = useState<Decision>();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");

  function decide(value: Decision) {
    setDecision(value);
    setRejecting(false);
    toast.success(value === "approved" ? "Request approved" : "Request rejected");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laboratory freezers for Jakarta"
        description={
          <span className="flex flex-wrap gap-x-4">
            PR-3307
            {!decision && <Status tone="warning">Waiting for finance</Status>}
            {decision === "approved" && <Status tone="success">Approved</Status>}
            {decision === "rejected" && <Status tone="destructive">Rejected</Status>}
          </span>
        }
        backHref="/dashboard/samples"
        actions={
          !decision && (
            <>
              <Button variant="outline" onClick={() => setRejecting(true)}>
                Reject
              </Button>
              <Button onClick={() => decide("approved")}>Approve</Button>
            </>
          )
        }
      />
      <Stepper
        steps={approvals.map((step, i) =>
          i === 2 && decision
            ? { ...step, description: decision === "approved" ? "You, just now" : "Rejected by you" }
            : step
        )}
        current={decision === "approved" ? 3 : 2}
        status={decision === "rejected" ? "error" : "active"}
      />
      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        {children}
        <ContentSection title="History">
          <Timeline
            items={[
              ...(decision
                ? [{
                    id: "now",
                    icon: Check,
                    title: `You ${decision} the request`,
                    time: "Just now",
                    body: decision === "rejected" ? reason : undefined,
                  }]
                : []),
              ...history,
            ]}
          />
        </ContentSection>
      </div>
      <Modal
        open={rejecting}
        onOpenChange={setRejecting}
        title="Reject request"
        description="Hannah Vogel will see your reason."
      >
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            decide("rejected");
          }}
        >
          <FormField id="reason" label="Reason">
            <Textarea
              id="reason"
              required
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </FormField>
          <ModalActions>
            <Button variant="outline" onClick={() => setRejecting(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive">
              Reject request
            </Button>
          </ModalActions>
        </form>
      </Modal>
    </div>
  );
}
