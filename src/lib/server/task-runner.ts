import "server-only";

import { after } from "next/server";
import { env } from "@/config/env";
import { reportError } from "./report-error";
import { RuleError } from "./rules";
import { failRun, finishRun, getCallbackToken, getTaskKind, readRun, saveProgress, STOPPED, type Run } from "./services/background-task.service";

/** A route that starts tasks exports the same as `maxDuration`: Vercel stops everything after it. */
const MAX_MS = 300_000;
/** Stops by itself before that, with room for one more step and a clear message. */
const STOP_MS = MAX_MS - 60_000;

async function work(run: Run): Promise<void> {
  const until = Date.now() + STOP_MS;
  // Read again before every step: someone can have paused or cancelled it.
  for (let task = await readRun(run); task; task = await readRun(run)) {
    const kind = getTaskKind(task.kind);
    const context = { id: task.id, tenantId: task.tenantId, userId: task.userId, input: kind.input.parse(task.input), attempt: task.attempt };
    if (!("run" in kind)) {
      // From here on, the other system tells how far it is.
      const url = `${env.APP_URL}/api/tasks/${task.id}/callback`;
      return kind.start({ ...context, callback: { url, token: getCallbackToken(run) } });
    }
    if (task.done >= task.total) return void (await finishRun(run));
    if (Date.now() > until) return void (await failRun(run, STOPPED));
    await kind.run(task.done, context);
    await saveProgress(run, task.done + 1, kind);
  }
}

/** Works on a task after the answer was sent. Whatever happens, the person hears about it. */
export function runInBackground(run: Run): void {
  after(async () => {
    try {
      await work(run);
    } catch (error) {
      if (!(error instanceof RuleError)) await reportError(error, "background-task");
      await failRun(run, error instanceof RuleError ? error.message : "Something went wrong. Try again goes on where it was.");
    }
  });
}
