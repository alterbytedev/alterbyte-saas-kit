import { beforeEach, describe, expect, it, vi } from "vitest";

const { prisma } = vi.hoisted(() => ({
  prisma: { payment: { updateMany: vi.fn(), update: vi.fn(), create: vi.fn() } },
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/prisma", () => ({ prisma }));
vi.mock("@/config/env", () => ({
  env: { XENDIT_CALLBACK_TOKEN: "callback-secret", XENDIT_SECRET_KEY: "", STRIPE_SECRET_KEY: "", STRIPE_WEBHOOK_SECRET: "" },
}));

import { PLANS, findPlan } from "@/config/payments";
import { applyStripeEvent, receiveXendit } from "@/lib/server/services/payment.service";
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
      where: { tenantId: "tenant-2", subscriptionId: "sub_1" },
      data: { status: "canceled" },
    });
  });

  it("ignore a subscription without a reference: no tenant, no change", async () => {
    const event = { type: "customer.subscription.updated", data: { object: { id: "sub_9", status: "active", metadata: {} } } } as unknown as Stripe.Event;
    await applyStripeEvent(event);
    expect(prisma.payment.updateMany).not.toHaveBeenCalled();
  });
});
