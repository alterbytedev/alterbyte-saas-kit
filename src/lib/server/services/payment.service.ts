import "server-only";

import { randomUUID } from "node:crypto";
import type Stripe from "stripe";
import { providerKeysSet, type Plan } from "@/config/payments";
import { PROVIDER_NAMES, type PaymentProvider } from "@/config/payment-providers";
import { env } from "@/config/env";
import { prisma } from "../prisma";
import { RuleError } from "../rules";
import { getSiteConfig } from "../site-config";
import { createStripeCheckout, endStripeSubscription, readStripeEvent } from "../payments/stripe";
import { createXenditInvoice, isXenditMessage } from "../payments/xendit";
import { recordError } from "./error.service";

/**
 * Starts paying for a plan with the provider the admin chose. The row is made first, so a message from the
 * provider always finds it; if the provider refuses, the row says "failed". `returnPath` is the page to come back to.
 */
export async function startPayment(tenant: { id: string }, user: { email: string }, plan: Plan, returnPath: string): Promise<string> {
  const { paymentProvider } = await getSiteConfig();
  if (paymentProvider === "none") throw new RuleError("Payments are not set up. An admin chooses a provider in the site settings.");
  const provider = paymentProvider as PaymentProvider;
  if (!providerKeysSet(provider)) throw new RuleError(`The keys of ${PROVIDER_NAMES[provider]} are not set in the environment.`);
  if (provider === "xendit" && plan.mode === "subscription") {
    throw new RuleError("Xendit takes one-time payments only. Choose a plan without repeats, or use Stripe.");
  }

  if (plan.mode === "subscription") {
    const running = await prisma.payment.findFirst({
      where: { tenantId: tenant.id, planId: plan.id, status: { in: LIVE_SUBSCRIPTION } },
      select: { id: true },
    });
    if (running) throw new RuleError("You have this subscription already.");
  }

  // The tenant is part of the reference, so a message from the provider can name it in its change.
  const reference = `${tenant.id}.${randomUUID()}`;
  const amount = provider === "stripe" ? plan.usd : plan.idr;
  const currency = provider === "stripe" ? "USD" : "IDR";
  const payment = await prisma.payment.create({
    data: { tenantId: tenant.id, provider, planId: plan.id, mode: plan.mode, amount, currency, externalId: reference },
  });

  const returnTo = `${env.APP_URL}${returnPath}`;
  try {
    return provider === "stripe"
      ? await createStripeCheckout(plan, reference, user.email, returnTo)
      : await createXenditInvoice(plan, reference, user.email, returnTo);
  } catch (error) {
    await prisma.payment.update({ where: { id: payment.id, tenantId: tenant.id }, data: { status: "failed" } });
    await recordError(error, { source: "server", kind: "payment" });
    throw new RuleError(`${PROVIDER_NAMES[provider]} did not start the payment. Try again in a moment.`);
  }
}

/** The tenant a reference was made for. A message from the provider has no tenant of its own, so it comes from here. */
function tenantOf(reference: string): string | null {
  const dot = reference.indexOf(".");
  return dot > 0 ? reference.slice(0, dot) : null;
}

type PaymentStatus = "pending" | "paid" | "active" | "ending" | "past_due" | "canceled" | "failed";

/** A subscription that still charges, or will when the card works again. */
export const LIVE_SUBSCRIPTION: string[] = ["active", "past_due"];

/** Changes the row of a payment that still waits. Only the provider's message gets here, with the reference it was given. */
async function markPending(reference: string | undefined, status: PaymentStatus, subscriptionId?: string) {
  const tenantId = reference ? tenantOf(reference) : null;
  if (!tenantId) return;
  await prisma.payment.updateMany({
    where: { tenantId, externalId: reference, status: "pending" },
    data: { status, ...(subscriptionId ? { subscriptionId } : {}) },
  });
}

/** What a Stripe subscription is for us. A card that failed is not the end: Stripe tries it again. */
function readSubscriptionStatus(subscription: Stripe.Subscription): PaymentStatus {
  switch (subscription.status) {
    case "active":
    case "trialing":
      return subscription.cancel_at_period_end || subscription.cancel_at ? "ending" : "active";
    case "canceled":
    case "incomplete_expired":
      return "canceled";
    default:
      return "past_due";
  }
}

/** Reads a Stripe message, and records it. Throws when the signature is not right. */
export async function receiveStripe(body: string, signature: string): Promise<void> {
  const event = readStripeEvent(body, signature);
  await applyStripeEvent(event);
}

export async function applyStripeEvent(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case "checkout.session.completed":
    // A bank transfer: the page is done first, the money comes days later.
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object;
      if (session.payment_status === "unpaid") return;
      const subscription = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
      return markPending(session.metadata?.reference, session.mode === "subscription" ? "active" : "paid", subscription);
    }
    case "checkout.session.async_payment_failed":
    case "checkout.session.expired":
      return markPending(event.data.object.metadata?.reference, "failed");
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const subscription = event.data.object;
      const reference = subscription.metadata?.reference;
      const tenantId = reference ? tenantOf(reference) : null;
      if (!tenantId) return;
      await prisma.payment.updateMany({
        // Messages can come in the wrong order: a subscription that has ended never comes back.
        where: { tenantId, subscriptionId: subscription.id, status: { not: "canceled" } },
        data: { status: event.type === "customer.subscription.deleted" ? "canceled" : readSubscriptionStatus(subscription) },
      });
    }
  }
}

/** Ends a subscription of this tenant at the end of the month that is paid. */
export async function cancelSubscription(tenantId: string, paymentId: string): Promise<void> {
  const payment = await prisma.payment.findFirst({
    where: { id: paymentId, tenantId, status: { in: LIVE_SUBSCRIPTION } },
    select: { subscriptionId: true },
  });
  if (!payment?.subscriptionId) throw new RuleError("This subscription has ended already.");
  try {
    await endStripeSubscription(payment.subscriptionId);
  } catch (error) {
    await recordError(error, { source: "server", kind: "payment" });
    throw new RuleError("Stripe did not end the subscription. Try again in a moment.");
  }
  await prisma.payment.updateMany({ where: { id: paymentId, tenantId, status: { in: LIVE_SUBSCRIPTION } }, data: { status: "ending" } });
}

/** Reads a Xendit message: its token must be the one we were given. Throws when it is not. */
export async function receiveXendit(token: string | null, body: unknown): Promise<void> {
  if (!isXenditMessage(token)) throw new Error("Wrong callback token");
  const { external_id, status } = (body ?? {}) as { external_id?: unknown; status?: unknown };
  if (typeof external_id !== "string") return;
  if (status === "PAID" || status === "SETTLED") await markPending(external_id, "paid");
  else if (status === "EXPIRED") await markPending(external_id, "failed");
}

/** The payments of a tenant, newest first. */
export function listPayments(tenantId: string, take = 20) {
  return prisma.payment.findMany({ where: { tenantId }, orderBy: { createdAt: "desc" }, take });
}
