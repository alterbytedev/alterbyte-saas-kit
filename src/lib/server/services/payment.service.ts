import "server-only";

import { randomUUID } from "node:crypto";
import type Stripe from "stripe";
import { providerKeysSet, type Plan } from "@/config/payments";
import { PROVIDER_NAMES, type PaymentProvider } from "@/config/payment-providers";
import { env } from "@/config/env";
import { prisma } from "../prisma";
import { RuleError } from "../rules";
import { getSiteConfig } from "../site-config";
import { createStripeCheckout, readStripeEvent } from "../payments/stripe";
import { createXenditInvoice, isXenditMessage } from "../payments/xendit";
import { recordError } from "./error.service";

/**
 * Starts paying for a plan with the provider the admin chose. The row is made first, so a message from the
 * provider always finds it; if the provider refuses, the row says "failed".
 */
export async function startPayment(tenant: { id: string }, user: { id: string; email: string }, plan: Plan): Promise<string> {
  const { paymentProvider } = await getSiteConfig();
  if (paymentProvider === "none") throw new RuleError("Payments are not set up. An admin chooses a provider in the site settings.");
  const provider = paymentProvider as PaymentProvider;
  if (!providerKeysSet(provider)) throw new RuleError(`The keys of ${PROVIDER_NAMES[provider]} are not set in the environment.`);
  if (provider === "xendit" && plan.mode === "subscription") {
    throw new RuleError("Xendit takes one-time payments only. Choose a plan without repeats, or use Stripe.");
  }

  // The tenant is part of the reference, so a message from the provider can name it in its change.
  const reference = `${tenant.id}.${randomUUID()}`;
  const amount = provider === "stripe" ? plan.usd : plan.idr;
  const currency = provider === "stripe" ? "USD" : "IDR";
  const payment = await prisma.payment.create({
    data: { tenantId: tenant.id, provider, planId: plan.id, mode: plan.mode, amount, currency, externalId: reference },
  });

  const returnTo = `${env.APP_URL}/dashboard/samples/billing`;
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

/** Changes the row of a payment that still waits. Only the provider's message gets here, with the reference it was given. */
async function markPending(reference: string, status: "paid" | "active" | "failed", subscriptionId?: string) {
  const tenantId = tenantOf(reference);
  if (!tenantId) return;
  await prisma.payment.updateMany({
    where: { tenantId, externalId: reference, status: "pending" },
    data: { status, ...(subscriptionId ? { subscriptionId } : {}) },
  });
}

/** Reads a Stripe message, and records it. Throws when the signature is not right. */
export async function receiveStripe(body: string, signature: string): Promise<void> {
  const event = readStripeEvent(body, signature);
  await applyStripeEvent(event);
}

export async function applyStripeEvent(event: Stripe.Event): Promise<void> {
  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const reference = session.metadata?.reference;
    if (!reference) return;
    if (session.mode === "subscription") {
      const subscription = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
      await markPending(reference, "active", subscription);
    } else if (session.payment_status === "paid") {
      await markPending(reference, "paid");
    }
    return;
  }
  if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
    const subscription = event.data.object;
    const reference = subscription.metadata?.reference;
    const tenantId = reference ? tenantOf(reference) : null;
    if (!tenantId) return;
    const alive = event.type !== "customer.subscription.deleted" && (subscription.status === "active" || subscription.status === "trialing");
    await prisma.payment.updateMany({
      where: { tenantId, subscriptionId: subscription.id },
      data: { status: alive ? "active" : "canceled" },
    });
  }
}

/** Reads a Xendit message: its token must be the one we were given. Throws when it is not. */
export async function receiveXendit(token: string | null, body: unknown): Promise<void> {
  if (!isXenditMessage(token)) throw new Error("Wrong callback token");
  const { external_id, status } = (body ?? {}) as { external_id?: unknown; status?: unknown };
  if (typeof external_id !== "string") return;
  if (status === "PAID") await markPending(external_id, "paid");
  else if (status === "EXPIRED") await markPending(external_id, "failed");
}

/** The payments of a tenant, newest first. */
export function listPayments(tenantId: string, take = 20) {
  return prisma.payment.findMany({ where: { tenantId }, orderBy: { createdAt: "desc" }, take });
}
