"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { switchWorkspace } from "@/lib/server/workspace-actions";

/** For an empty list: the data may be in the person's other workspace. */
export function SwitchWorkspaceButton({ id, name }: { id: string; name: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="outline"
      loading={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await switchWorkspace(id);
          if (result?.error) toast.error(result.error);
        })
      }
    >
      Switch to {name}
    </Button>
  );
}
