"use client";

import { Button } from "@/components/ui";
import { useServerAction } from "@/hooks";
import { stopImpersonating } from "@/lib/server/impersonation-actions";

export function StopImpersonatingButton() {
  const { run, pending } = useServerAction();
  return (
    <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => stopImpersonating())}>
      Back to my account
    </Button>
  );
}
