import "server-only";

import { webhooks } from "@/config/webhooks";
import { prisma } from "@/lib/server/prisma";
import { reportError } from "@/lib/server/report-error";
import { daysFromNow } from "@/lib/utils";

/** Longer than others go on sending a message again. */
const KEEP_DAYS = 30;

export type WebhookResult = "done" | "again" | "ignored" | "unknown" | "invalid";

/**
 * Handles a message of another system once, however often it is sent. When it fails,
 * nothing is saved and it throws, so the sender tries again.
 */
export async function receiveMessage(sender: string, headers: Headers, body: string): Promise<WebhookResult> {
  // A name such as "toString" is not one of ours.
  const webhook = Object.hasOwn(webhooks, sender) ? webhooks[sender] : undefined;
  const message = webhook?.read(headers, body);
  if (!webhook || !message) return "unknown";
  const kind = Object.hasOwn(webhook.events, message.type) ? webhook.events[message.type] : undefined;
  if (!kind) return "ignored";
  const parsed = kind.data.safeParse(message.data);
  if (!parsed.success) {
    const fields = parsed.error.issues.map(({ path }) => path.join(".")).join(", ");
    await reportError(new Error(`${message.type} of ${sender} has other data than expected: ${fields}`), "webhook");
    return "invalid";
  }

  const handled = await prisma.$transaction(async (tx) => {
    // The same message at the same moment waits here until the first one is saved.
    const { count } = await tx.webhookMessage.createMany({ data: [{ sender, id: message.id }], skipDuplicates: true });
    if (count === 0) return null;
    const after = await kind.handle(parsed.data, tx);
    await tx.webhookMessage.deleteMany({ where: { receivedAt: { lt: daysFromNow(-KEEP_DAYS) } } });
    return { after };
  });
  if (!handled) return "again";
  // It is saved now. Failing here may not make them send it again.
  if (handled.after) await handled.after().catch((error: unknown) => reportError(error, "webhook"));
  return "done";
}
