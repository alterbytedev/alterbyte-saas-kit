"use server";

import { z } from "zod";
import { automation } from "@/config/systems";
import { parseForm, type ActionResult } from "@/lib/forms";
import { showRules, withActionPermission } from "@/lib/server/action-helpers";
import { callSystem } from "@/lib/server/call-system";
import { getActiveTenant } from "@/lib/server/tenant";
import { amountsSchema, summarySchema, type Summary } from "./schema";

const NOT_SET_UP = "The Python service is not set up.";

/** Quick work: the person waits for the answer. */
export async function summarize(formData: FormData): Promise<ActionResult<Summary>> {
  return withActionPermission(["samples:view"], async () => {
    const parsed = parseForm(amountsSchema, formData);
    if (!parsed.success) return parsed;
    if (!automation) return { error: NOT_SET_UP };
    const system = automation;
    // It only calculates, so asking twice does no harm. The key allows that.
    const ask = async () => ({ data: await callSystem(system, "/summary", { answer: summarySchema, body: parsed.data, key: crypto.randomUUID() }) });
    return (await showRules(ask)) as ActionResult<Summary>;
  });
}

/** Asks for news. It comes later, as a message to `/api/webhooks/automation`. */
export async function checkStock(): Promise<ActionResult> {
  return withActionPermission(["samples:view"], async (user) => {
    if (!automation) return { error: NOT_SET_UP };
    const system = automation;
    const tenant = await getActiveTenant(user);
    return showRules(async () => {
      await callSystem(system, "/stock-checks", { answer: z.object({ accepted: z.literal(true) }), body: { tenantId: tenant.id, userId: user.id } });
      return { success: true };
    });
  });
}
