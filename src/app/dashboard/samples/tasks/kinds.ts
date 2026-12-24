import "server-only";

import { z } from "zod";
import { RuleError } from "@/lib/server/rules";
import { receiveCallback } from "@/lib/server/services/background-task.service";
import { defineTask } from "@/lib/server/task-kind";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const shared = { permission: "samples:view", href: "/dashboard/samples/tasks" } as const;

/** Ten steps of a second. A real step reads a hundred rows, makes a page or calls an API. */
export const sampleReport = defineTask({
  ...shared,
  title: "Monthly report",
  input: z.object({ breaks: z.boolean().default(false) }),
  steps: 10,
  run: async (step, { input, attempt }) => {
    await wait(1000);
    // Only the first time, so "Try again" shows that it goes on from here.
    if (input.breaks && attempt === 1 && step === 5) throw new RuleError("The service for exchange rates did not answer.");
  },
});

/** Stands in for a system somewhere else. A real one gets the address and the token, and calls it with `fetch`. */
async function pretendToBeAnotherSystem(id: string, token: string, done = 10): Promise<void> {
  await wait(1200);
  const isOver = done >= 100;
  const isHeard = await receiveCallback(id, token, isOver ? { status: "succeeded" } : { status: "running", done });
  // Not heard: someone cancelled it here, so there is no reason to go on.
  if (isHeard && !isOver) await pretendToBeAnotherSystem(id, token, done + 15);
}

export const orderExport = defineTask({
  ...shared,
  title: "Order export",
  input: z.object({}),
  // Percent: only the other system knows how much there is to do.
  steps: 100,
  start: ({ id, callback }) => pretendToBeAnotherSystem(id, callback.token),
});
