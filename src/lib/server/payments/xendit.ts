import "server-only";

import { timingSafeEqual } from "node:crypto";
import { env } from "@/config/env";
import type { Plan } from "@/config/payments";

const API = "https://api.xendit.co/v2/invoices";

/** An invoice Xendit shows to the person, who pays it in rupiah by bank, e-wallet or card. */
export async function createXenditInvoice(plan: Plan, reference: string, email: string, returnTo: string): Promise<string> {
  if (!env.XENDIT_SECRET_KEY) throw new Error("XENDIT_SECRET_KEY is not set");
  const response = await fetch(API, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${env.XENDIT_SECRET_KEY}:`).toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      external_id: reference,
      amount: plan.idr,
      currency: "IDR",
      payer_email: email,
      description: plan.name,
      success_redirect_url: `${returnTo}?paid=1`,
      failure_redirect_url: `${returnTo}?paid=0`,
      invoice_duration: 86_400,
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`Xendit answered ${response.status}`);
  const invoice = (await response.json()) as { invoice_url?: string };
  if (!invoice.invoice_url) throw new Error("Xendit did not give a page to pay on");
  return invoice.invoice_url;
}

/** Xendit sends the token it was given with each message. Anyone else's message is refused. */
export function isXenditMessage(token: string | null): boolean {
  const expected = env.XENDIT_CALLBACK_TOKEN;
  if (!expected || !token) return false;
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
