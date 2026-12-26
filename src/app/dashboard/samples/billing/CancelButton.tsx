"use client";

import { useState } from "react";
import { Button, ConfirmDialog } from "@/components/ui";
import { cancelPlanSubscription } from "./actions";

export function CancelButton({ paymentId, planName }: { paymentId: string; planName: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        Cancel
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Cancel ${planName}?`}
        description="You are not charged again. The plan works until the end of the month you paid for."
        confirmLabel="Cancel subscription"
        cancelLabel="Keep it"
        variant="destructive"
        onConfirm={() => cancelPlanSubscription(paymentId)}
      />
    </>
  );
}
