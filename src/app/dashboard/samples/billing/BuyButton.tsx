"use client";

import { Button } from "@/components/ui";
import { useServerAction } from "@/hooks";
import { startPlanPayment } from "./actions";

/** Sends the person to the page of the provider. Stays busy until it is reached. */
export function BuyButton({ planId, disabled }: { planId: string; disabled?: boolean }) {
  const { run, pending } = useServerAction();
  return (
    <Button
      disabled={pending || disabled}
      onClick={() =>
        run(async () => {
          const result = await startPlanPayment(planId);
          if (result?.data?.url) window.location.assign(result.data.url);
          return result?.error ? { error: result.error } : undefined;
        })
      }
    >
      {pending ? "Opening…" : "Pay"}
    </Button>
  );
}
