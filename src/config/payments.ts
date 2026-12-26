import "server-only";

import { env } from "./env";
import type { PaymentProvider } from "./payment-providers";

/**
 * The plans of the sample. Stripe charges in dollars (cents), Xendit in rupiah. Xendit takes one-time payments
 * only, so a plan with `mode: "subscription"` is for Stripe. Change these numbers to your own prices.
 */
export interface Plan {
  id: string;
  name: string;
  description: string;
  mode: "payment" | "subscription";
  /** In cents */
  usd: number;
  /** In whole rupiah */
  idr: number;
}

export const PLANS: readonly Plan[] = [
  { id: "starter", name: "Starter", description: "One payment. Lasts as long as you need it.", mode: "payment", usd: 900, idr: 150_000 },
  { id: "pro", name: "Pro", description: "Every month, cancel any time. Stripe only.", mode: "subscription", usd: 1900, idr: 300_000 },
];

export function findPlan(id: string): Plan | undefined {
  return PLANS.find((plan) => plan.id === id);
}

/** Whether the keys of a provider are in the environment. Shows in the site settings, the keys themselves never do. */
export function providerKeysSet(provider: PaymentProvider): boolean {
  return provider === "stripe" ? Boolean(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET) : Boolean(env.XENDIT_SECRET_KEY && env.XENDIT_CALLBACK_TOKEN);
}
