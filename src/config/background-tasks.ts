import "server-only";

import type { TaskKind } from "@/lib/server/task-kind";
// samples:start
import { salesForecast } from "@/app/dashboard/samples/systems/kinds";
import { orderExport, sampleReport } from "@/app/dashboard/samples/tasks/kinds";
// samples:end

/**
 * All work that can go on in the background, by name. The name is saved with each
 * task, so do not change it while tasks with it are unfinished.
 */
export const taskKinds: Readonly<Record<string, TaskKind>> = {
  // samples:start
  "sample-report": sampleReport,
  "sample-export": orderExport,
  "sample-forecast": salesForecast,
  // samples:end
};
