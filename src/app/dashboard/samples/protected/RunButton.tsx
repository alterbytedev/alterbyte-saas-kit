"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { runSample } from "./actions";

export function RunButton({ allowed }: { allowed: boolean }) {
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        disabled={!allowed || pending}
        onClick={() =>
          startTransition(async () => {
            const result = await runSample();
            if (result?.error) toast.error(result.error);
            else toast.success("The server allowed it");
          })
        }
      >
        Run action
      </Button>
      {!allowed && <p className="text-muted-foreground">Your role can open this page, but not use the button.</p>}
    </div>
  );
}
