import "server-only";

import Stripe from "stripe";
import { env } from "@/config/env";
import type { Plan } from "@/config/payments";

let client: Stripe | undefined;

function stripe(): Stripe {
  if (!env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY is not set");
  client ??= new Stripe(env.STRIPE_SECRET_KEY, { timeout: 15_000 });
  return client;
}

/** A page of Stripe where the person pays. `reference` comes back in the message that says it was paid. */
export async function createStripeCheckout(plan: Plan, reference: string, email: string, returnTo: string): Promise<string> {
  const session = await stripe().checkout.sessions.create({
    mode: plan.mode,
    customer_email: email,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: plan.usd,
          product_data: { name: plan.name },
          ...(plan.mode === "subscription" ? { recurring: { interval: "month" as const } } : {}),
        },
      },
    ],
    metadata: { reference },
    subscription_data: plan.mode === "subscription" ? { metadata: { reference } } : undefined,
    success_url: `${returnTo}?paid=1`,
    cancel_url: `${returnTo}?paid=0`,
  });
  if (!session.url) throw new Error("Stripe did not give a page to pay on");
  return session.url;
}

/** Stops the next charge. What is paid already stays until the end of the month. */
export async function endStripeSubscription(subscriptionId: string): Promise<void> {
  await stripe().subscriptions.update(subscriptionId, { cancel_at_period_end: true });
}

/** Checks that the message really comes from Stripe. Throws when it does not. */
export function readStripeEvent(body: string, signature: string): Stripe.Event {
  if (!env.STRIPE_WEBHOOK_SECRET) throw new Error("STRIPE_WEBHOOK_SECRET is not set");
  // Outside the try: a missing key is our mistake, not a wrong signature.
  const { webhooks } = stripe();
  try {
    return webhooks.constructEvent(body, signature, env.STRIPE_WEBHOOK_SECRET);
  } catch {
    // Whatever Stripe says about it, the answer is the same: not from Stripe.
    throw new Error("Wrong signature");
  }
}
