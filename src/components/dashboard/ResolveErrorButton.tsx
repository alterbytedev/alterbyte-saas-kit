"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { resolveError } from "@/lib/server/error-actions";

export function ResolveErrorButton({ id, resolved }: { id: string; resolved: boolean }) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="outline"
      loading={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await resolveError(id, !resolved);
          if (result?.error) toast.error(result.error);
          else toast.success(resolved ? "Opened again" : "Marked as fixed. It opens again if it comes back.");
        })
      }
    >
      {resolved ? "Open again" : "Mark as fixed"}
    </Button>
  );
}
