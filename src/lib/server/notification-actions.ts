"use server";

import { z } from "zod";
import type { ActionResult } from "@/lib/forms";
import { requireVerifiedAuth } from "./auth";
import { markRead } from "./services/notification.service";

const idsSchema = z.array(z.string().max(40)).max(100);

/** Only ever the person's own. No permission: everyone may read what is for them. */
export async function markNotificationsRead(ids: string[]): Promise<ActionResult> {
  const user = await requireVerifiedAuth();
  const parsed = idsSchema.safeParse(ids);
  if (!parsed.success) return { error: "These notifications could not be marked." };
  await markRead(user.id, parsed.data);
  return { success: true };
}
