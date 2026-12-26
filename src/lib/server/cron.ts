import "server-only";

import { Cron } from "croner";
import { cronJobs, type CronJobDefinition } from "@/config/cron";
import { recordError } from "./services/error.service";

const started = globalThis as typeof globalThis & { __cronStarted?: boolean };

/**
 * Starts every job once per server process. A job that is still running is not started again
 * (`protect`). With several servers, each one runs the jobs: use a job that is safe to repeat, or
 * turn it off on all but one with CRON_ENABLED=false. Serverless hosts need their own scheduler.
 */
export function startCron(jobs: readonly CronJobDefinition[] = cronJobs): Cron[] {
  if (started.__cronStarted) return [];
  started.__cronStarted = true;
  return jobs.map(
    ({ name, pattern, run }) =>
      new Cron(pattern, { name, protect: true }, async () => {
        try {
          await run();
        } catch (error) {
          // Nothing waits for a timer: the error goes to the error log, and the next run tries again.
          await recordError(error, { source: "server", kind: "background" });
        }
      })
  );
}
