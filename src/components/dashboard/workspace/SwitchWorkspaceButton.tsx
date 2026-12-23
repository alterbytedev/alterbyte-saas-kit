"use client";

import { Button } from "@/components/ui";
import { useServerAction } from "@/hooks";
import { switchWorkspace } from "@/lib/server/workspace-actions";

/** For an empty list: the data may be in the person's other workspace. */
export function SwitchWorkspaceButton({ id, name }: { id: string; name: string }) {
  const { run, pending } = useServerAction();
  return (
    <Button variant="outline" loading={pending} onClick={() => run(() => switchWorkspace(id))}>
      Switch to {name}
    </Button>
  );
}
