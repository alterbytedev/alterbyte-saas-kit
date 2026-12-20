"use client";

import { useEffect, useState } from "react";
import { Play, RotateCcw } from "lucide-react";
import { Button, Stepper } from "@/components/ui";

const steps = [
  { label: "Upload file", description: "customers.csv" },
  { label: "Check rows", description: "2,480 rows" },
  { label: "Import", description: "Into Customers" },
  { label: "Notify team", description: "By email" },
];

/** Stand-in for a background job. Replace the timer with your job's real status. */
export function LiveRun() {
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(35);
  const total = steps.length * 100;
  const finished = done >= total;

  useEffect(() => {
    if (!running || finished) return;
    const timer = setInterval(() => setDone((d) => Math.min(total, d + 4)), 120);
    return () => clearInterval(timer);
  }, [running, finished, total]);

  const current = Math.floor(done / 100);

  return (
    <div className="space-y-4">
      <Stepper
        steps={steps}
        current={current}
        status={running ? "loading" : "active"}
        progress={done % 100}
      />
      <div className="flex items-center gap-3">
        {finished ? (
          <Button
            variant="outline"
            onClick={() => {
              setDone(0);
              setRunning(true);
            }}
          >
            <RotateCcw />
            Run again
          </Button>
        ) : (
          <Button variant="outline" onClick={() => setRunning(!running)}>
            {!running && <Play />}
            {running ? "Pause" : "Run"}
          </Button>
        )}
        <p className="text-muted-foreground" aria-live="polite">
          {finished ? "Import finished." : `Step ${current + 1} of ${steps.length}`}
        </p>
      </div>
    </div>
  );
}
