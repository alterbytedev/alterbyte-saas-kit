"use client";

import { Button } from "@/components/ui";
import { useServerAction } from "@/hooks";
import { runSample } from "./actions";

export function RunButton({ allowed }: { allowed: boolean }) {
  const { run, pending } = useServerAction();

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        disabled={!allowed || pending}
        onClick={() => run(runSample, "The server allowed it")}
      >
        Run action
      </Button>
      {!allowed && <p className="text-muted-foreground">Your role can open this page, but not use the button.</p>}
    </div>
  );
}
