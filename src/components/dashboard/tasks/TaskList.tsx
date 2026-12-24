"use client";

import { useState } from "react";
import { ListChecks, Pause, Play, RotateCcw } from "lucide-react";
import { Button, ConfirmDialog, EmptyState, Progress, Skeleton, Status } from "@/components/ui";
import type { useBackgroundTasks } from "@/hooks";
import type { BackgroundTaskStatus } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";

const STATES: Record<BackgroundTaskStatus, { label: string; tone: "neutral" | "success" | "warning" | "destructive"; bar?: "success" | "warning" | "destructive" }> = {
  running: { label: "Running", tone: "neutral" },
  paused: { label: "Paused", tone: "warning", bar: "warning" },
  succeeded: { label: "Done", tone: "success", bar: "success" },
  failed: { label: "Failed", tone: "destructive", bar: "destructive" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

/** The own background tasks with their progress. Give it what `useBackgroundTasks` returns. */
export function TaskList({ tasks, isLoading, isBusy, change }: Omit<ReturnType<typeof useBackgroundTasks>, "start">) {
  const [cancelling, setCancelling] = useState<{ id: string; title: string }>();

  if (isLoading) return <Skeleton className="h-24 w-full" />;
  if (tasks.length === 0) return <EmptyState icon={ListChecks} title="No tasks yet" description="What you start appears here, and goes on when you leave the page." />;

  return (
    <>
      <ul className="divide-y divide-border rounded-lg border border-border">
        {tasks.map(({ id, title, status, done, total, error, canPause, createdAt }) => {
          const { label, tone, bar } = STATES[status];
          return (
            <li key={id} className="grid gap-x-6 gap-y-2 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_12rem] sm:items-center">
              <div className="min-w-0">
                <p className="truncate font-medium">{title}</p>
                <p className="text-xs text-muted-foreground">{formatDateTime(createdAt)}</p>
              </div>
              <div className="min-w-0">
                <div className="flex justify-between gap-4">
                  <Status tone={tone}>{label}</Status>
                  <span className="text-muted-foreground tabular-nums">{total === 100 ? `${done}%` : `${done} of ${total}`}</span>
                </div>
                <Progress label={title} hideLabel value={(done / total) * 100} tone={bar} className="mt-1.5" />
                {error && <p className="mt-1.5 text-xs text-destructive">{error}</p>}
              </div>
              <div className="flex gap-2 empty:hidden sm:justify-end">
                {status === "running" && canPause && (
                  <Button variant="outline" size="sm" aria-label={`Pause ${title}`} disabled={isBusy} onClick={() => change(id, "pause")}><Pause />Pause</Button>
                )}
                {status === "paused" && (
                  <Button variant="outline" size="sm" aria-label={`Resume ${title}`} disabled={isBusy} onClick={() => change(id, "resume")}><Play />Resume</Button>
                )}
                {status === "failed" && (
                  <Button variant="outline" size="sm" aria-label={`Try again: ${title}`} disabled={isBusy} onClick={() => change(id, "resume")}><RotateCcw />Try again</Button>
                )}
                {(status === "running" || status === "paused") && (
                  <Button variant="ghost" size="sm" aria-label={`Cancel ${title}`} disabled={isBusy} onClick={() => setCancelling({ id, title })}>Cancel</Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <ConfirmDialog
        open={cancelling !== undefined}
        onOpenChange={() => setCancelling(undefined)}
        title="Cancel task"
        description={`Stop “${cancelling?.title ?? ""}” for good? What is done so far stays.`}
        confirmLabel="Cancel task"
        cancelLabel="Keep it"
        variant="destructive"
        onConfirm={async () => {
          if (cancelling) change(cancelling.id, "cancel");
        }}
      />
    </>
  );
}
