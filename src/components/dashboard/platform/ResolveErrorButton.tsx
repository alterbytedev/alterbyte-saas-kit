"use client";

import { Button } from "@/components/ui";
import { useServerAction } from "@/hooks";
import { resolveError } from "@/lib/server/error-actions";

export function ResolveErrorButton({ id, resolved }: { id: string; resolved: boolean }) {
  const { run, pending } = useServerAction();

  return (
    <Button
      variant="outline"
      loading={pending}
      onClick={() =>
        run(
          () => resolveError(id, !resolved),
          resolved ? "Opened again" : "Marked as fixed. It opens again if it comes back."
        )
      }
    >
      {resolved ? "Open again" : "Mark as fixed"}
    </Button>
  );
}
