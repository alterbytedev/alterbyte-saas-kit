import "server-only";

import { readOwnMessage, type Webhook } from "@/lib/server/webhook-kind";
import { automation } from "./systems";
// samples:start
import { stockLow } from "@/app/dashboard/samples/systems/events";
// samples:end

/** Who may send us messages, by the last part of the address: `/api/webhooks/automation`. */
export const webhooks: Readonly<Record<string, Webhook>> = {
  ...(automation && {
    automation: {
      read: readOwnMessage(automation.secret),
      events: {
        // samples:start
        "stock.low": stockLow,
        // samples:end
      },
    },
  }),
};
