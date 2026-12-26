import { beforeEach, describe, expect, it, vi } from "vitest";

const { prisma, stripe } = vi.hoisted(() => ({
  prisma: { payment: { updateMany: vi.fn(), update: vi.fn(), create: vi.fn(), findFirst: vi.fn() } },
  stripe: { createStripeCheckout: vi.fn(), endStripeSubscription: vi.fn(), readStripeEvent: vi.fn() },
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/prisma", () => ({ prisma }));
vi.mock("@/lib/server/payments/stripe", () => stripe);
vi.mock("@/lib/server/site-config", () => ({ getSiteConfig: async () => ({ paymentProvider: "stripe" }) }));
vi.mock("@/lib/server/services/error.service", () => ({ recordError: vi.fn() }));
vi.mock("@/config/env", () => ({
  env: { XENDIT_CALLBACK_TOKEN: "callback-secret", XENDIT_SECRET_KEY: "", STRIPE_SECRET_KEY: "sk", STRIPE_WEBHOOK_SECRET: "whsec", APP_URL: "https://app.example.com" },
}));

import { PLANS, findPlan } from "@/config/payments";
import { applyStripeEvent, cancelSubscription, receiveXendit, startPayment } from "@/lib/server/services/payment.service";
import { isXenditMessage } from "@/lib/server/payments/xendit";
import type Stripe from "stripe";

beforeEach(() => vi.resetAllMocks());

describe("plans", () => {
  it("has one plan that repeats, which only Stripe takes", () => {
    expect(PLANS.filter((plan) => plan.mode === "subscription").map((plan) => plan.id)).toEqual(["pro"]);
    expect(findPlan("starter")?.usd).toBe(900);
    expect(findPlan("nope")).toBeUndefined();
  });
});

describe("Xendit messages", () => {
  it("are refused without the right callback token", () => {
    expect(isXenditMessage("callback-secret")).toBe(true);
    expect(isXenditMessage("callback-secrex")).toBe(false);
    expect(isXenditMessage(null)).toBe(false);
  });

  it("mark a waiting payment paid, for its own tenant only", async () => {
    prisma.payment.updateMany.mockResolvedValue({ count: 1 });
    await receiveXendit("callback-secret", { external_id: "tenant-1.abc", status: "PAID" });
    expect(prisma.payment.updateMany).toHaveBeenCalledWith({
      where: { tenantId: "tenant-1", externalId: "tenant-1.abc", status: "pending" },
      data: { status: "paid" },
    });
  });

  it("refuse a message with the wrong token and change nothing", async () => {
    await expect(receiveXendit("wrong", { external_id: "tenant-1.abc", status: "PAID" })).rejects.toThrow("Wrong callback token");
    expect(prisma.payment.updateMany).not.toHaveBeenCalled();
  });
});

describe("Stripe messages", () => {
  it("activate a subscription that the reference of its tenant names", async () => {
    prisma.payment.updateMany.mockResolvedValue({ count: 1 });
    const event = {
      type: "checkout.session.completed",
      data: { object: { mode: "subscription", metadata: { reference: "tenant-2.xyz" }, subscription: "sub_1" } },
    } as unknown as Stripe.Event;
    await applyStripeEvent(event);
    expect(prisma.payment.updateMany).toHaveBeenCalledWith({
      where: { tenantId: "tenant-2", externalId: "tenant-2.xyz", status: "pending" },
      data: { status: "active", subscriptionId: "sub_1" },
    });
  });

  it("cancel a subscription that Stripe deleted, in the tenant of its reference", async () => {
    prisma.payment.updateMany.mockResolvedValue({ count: 1 });
    const event = {
      type: "customer.subscription.deleted",
      data: { object: { id: "sub_1", status: "canceled", metadata: { reference: "tenant-2.xyz" } } },
    } as unknown as Stripe.Event;
    await applyStripeEvent(event);
    expect(prisma.payment.updateMany).toHaveBeenCalledWith({
      where: { tenantId: "tenant-2", subscriptionId: "sub_1", status: { not: "canceled" } },
      data: { status: "canceled" },
    });
  });

  it("ignore a subscription without a reference: no tenant, no change", async () => {
    const event = { type: "customer.subscription.updated", data: { object: { id: "sub_9", status: "active", metadata: {} } } } as unknown as Stripe.Event;
    await applyStripeEvent(event);
    expect(prisma.payment.updateMany).not.toHaveBeenCalled();
  });

  const savedStatus = async (type: string, object: object) => {
    prisma.payment.updateMany.mockClear();
    await applyStripeEvent({ type, data: { object: { metadata: { reference: "tenant-2.xyz" }, ...object } } } as unknown as Stripe.Event);
    return prisma.payment.updateMany.mock.calls[0]?.[0].data.status as string | undefined;
  };

  it("wait for the money of a bank transfer, which comes days later or not at all", async () => {
    expect(await savedStatus("checkout.session.completed", { mode: "payment", payment_status: "unpaid" })).toBeUndefined();
    expect(await savedStatus("checkout.session.async_payment_succeeded", { mode: "payment", payment_status: "paid" })).toBe("paid");
    expect(await savedStatus("checkout.session.async_payment_failed", { mode: "payment" })).toBe("failed");
    expect(await savedStatus("checkout.session.expired", { mode: "payment" })).toBe("failed");
  });

  it("tell a card that failed from a subscription that ends or has ended", async () => {
    const updated = (subscription: object) => savedStatus("customer.subscription.updated", { id: "sub_1", ...subscription });
    expect(await updated({ status: "active" })).toBe("active");
    expect(await updated({ status: "past_due" })).toBe("past_due");
    expect(await updated({ status: "active", cancel_at_period_end: true })).toBe("ending");
    expect(await updated({ status: "canceled" })).toBe("canceled");
  });
});

describe("a subscription", () => {
  const start = () => startPayment({ id: "tenant-1" }, { email: "ana@example.com" }, findPlan("pro")!, "/dashboard/billing");

  it("is not sold twice to one tenant", async () => {
    prisma.payment.findFirst.mockResolvedValue({ id: "p1" });
    await expect(start()).rejects.toThrow("already");
    expect(prisma.payment.create).not.toHaveBeenCalled();
  });

  it("comes back to the page it was started from", async () => {
    prisma.payment.findFirst.mockResolvedValue(null);
    prisma.payment.create.mockResolvedValue({ id: "p1" });
    stripe.createStripeCheckout.mockResolvedValue("https://checkout.stripe.com/x");
    expect(await start()).toBe("https://checkout.stripe.com/x");
    expect(stripe.createStripeCheckout.mock.calls[0][3]).toBe("https://app.example.com/dashboard/billing");
  });

  it("is ended at Stripe, only for its own tenant", async () => {
    prisma.payment.findFirst.mockResolvedValue({ subscriptionId: "sub_1" });
    await cancelSubscription("tenant-1", "p1");
    expect(prisma.payment.findFirst.mock.calls[0][0].where).toMatchObject({ id: "p1", tenantId: "tenant-1" });
    expect(stripe.endStripeSubscription).toHaveBeenCalledWith("sub_1");
    expect(prisma.payment.updateMany.mock.calls[0][0].data).toEqual({ status: "ending" });
  });

  it("keeps running here when Stripe did not end it", async () => {
    prisma.payment.findFirst.mockResolvedValue({ subscriptionId: "sub_1" });
    stripe.endStripeSubscription.mockRejectedValue(new Error("down"));
    await expect(cancelSubscription("tenant-1", "p1")).rejects.toThrow("Stripe did not end");
    expect(prisma.payment.updateMany).not.toHaveBeenCalled();
  });
});
