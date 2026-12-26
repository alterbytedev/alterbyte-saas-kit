"use server";

import { revalidatePath } from "next/cache";
import { showRules, withActionPermission } from "@/lib/server/action-helpers";
import { getActiveTenant } from "@/lib/server/tenant";
import { RuleError } from "@/lib/server/rules";
import { cancelSubscription, startPayment } from "@/lib/server/services/payment.service";
import { findPlan } from "@/config/payments";
import type { ActionResult } from "@/lib/forms";

const PAGE = "/dashboard/samples/billing";

/** Starts paying for a plan. The answer is the page of the provider, where the person pays. */
export async function startPlanPayment(planId: string): Promise<ActionResult<{ url: string }>> {
  return withActionPermission(["samples:billing"], async (user) => {
    const plan = findPlan(planId);
    if (!plan) return { error: "That plan does not exist" };
    try {
      const tenant = await getActiveTenant(user);
      const url = await startPayment(tenant, user, plan, PAGE);
      return { success: true, data: { url } };
    } catch (error) {
      if (error instanceof RuleError) return { error: error.message };
      throw error;
    }
  });
}

/** Ends a subscription of the own tenant. It stays until the end of the month that is paid. */
export async function cancelPlanSubscription(paymentId: string): Promise<ActionResult> {
  return withActionPermission(["samples:billing"], (user) =>
    showRules(async () => {
      const tenant = await getActiveTenant(user);
      await cancelSubscription(tenant.id, paymentId);
      revalidatePath(PAGE);
    })
  );
}
