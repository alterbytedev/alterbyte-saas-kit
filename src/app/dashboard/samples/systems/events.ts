import "server-only";

import { z } from "zod";
import { notify } from "@/lib/server/services/notification.service";
import { defineEvent } from "@/lib/server/webhook-kind";

/** `send_event("stock.low", …)` in `services/automation/main.py`. */
export const stockLow = defineEvent({
  data: z.object({ tenantId: z.string(), userId: z.string(), product: z.string().max(100), left: z.number().int() }),
  // A real one first saves something with `tx`, the second argument.
  handle: async ({ tenantId, userId, product, left }) => () =>
    // With the tenant: someone who is not in it does not see it.
    notify([userId], { title: `${product} is almost sold out`, text: `${left} left. Python found this.`, href: "/dashboard/samples/systems", tenantId }),
});
