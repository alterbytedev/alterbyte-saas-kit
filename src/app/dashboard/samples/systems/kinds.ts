import "server-only";

import { z } from "zod";
import { automation } from "@/config/systems";
import { callSystem } from "@/lib/server/call-system";
import { RuleError } from "@/lib/server/rules";
import { defineTask } from "@/lib/server/task-kind";

/**
 * Work of the Python service, which tells at `callback` how far it is. Short, medium and long differ
 * only in seconds, and hours work the same: `start("sample-long", { seconds: 3 * 60 * 60 })`.
 */
const pythonJob = (title: string, seconds: number) =>
  defineTask({
    title,
    permission: "samples:view",
    href: "/dashboard/samples/systems",
    input: z.object({ seconds: z.number().int().min(1).max(4 * 60 * 60).default(seconds) }),
    steps: 100,
    start: async ({ id, attempt, input, callback }) => {
      if (!automation) throw new RuleError("The Python service is not set up.");
      await callSystem(automation, "/jobs", {
        answer: z.object({ accepted: z.literal(true) }),
        body: { seconds: input.seconds, callback },
        // Another one after Try again, or Python would think it has this already.
        key: `task-${id}-${attempt}`,
      });
    },
  });

export const shortJob = pythonJob("Short job", 5);
export const mediumJob = pythonJob("Medium job", 10);
export const longJob = pythonJob("Long job", 20);
