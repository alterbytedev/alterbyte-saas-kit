import "server-only";

import { deleteExpiredRateLimits } from "@/lib/server/rate-limit";

/**
 * Work that runs on a timer, by name. The pattern is cron: minute, hour, day, month, weekday.
 * On Vercel the pattern is not read: each job has its own line in vercel.json. A test compares the two.
 * Each run must be safe to repeat, because a run can start again after a restart.
 */
export interface CronJobDefinition {
  name: string;
  pattern: string;
  run: () => Promise<unknown>;
}

export const cronJobs: readonly CronJobDefinition[] = [
  { name: "cleanup-rate-limits", pattern: "*/10 * * * *", run: deleteExpiredRateLimits },
];
