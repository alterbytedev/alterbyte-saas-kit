import "server-only";

import { z } from "zod";
import { automation } from "@/config/systems";
import { callSystem } from "@/lib/server/call-system";
import { RuleError } from "@/lib/server/rules";
import { defineTask } from "@/lib/server/task-kind";

/** Long work of the Python service. It tells at `callback` how far it is. */
export const salesForecast = defineTask({
  title: "Sales forecast",
  permission: "samples:view",
  href: "/dashboard/samples/systems",
  input: z.object({ months: z.number().int().min(1).max(120).default(10) }),
  steps: 100,
  start: async ({ id, attempt, input, callback }) => {
    if (!automation) throw new RuleError("The Python service is not set up.");
    await callSystem(automation, "/forecasts", {
      answer: z.object({ accepted: z.literal(true) }),
      body: { months: input.months, callback },
      // Another one after Try again, or Python would think it has this already.
      key: `task-${id}-${attempt}`,
    });
  },
});
