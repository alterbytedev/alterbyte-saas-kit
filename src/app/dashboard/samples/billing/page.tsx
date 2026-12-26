import type { Metadata } from "next";
import { Page } from "@/components/layout/Page";
import { ContentSection } from "@/components/layout/ContentSection";
import { Callout, Status, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui";
import { PLANS, providerKeysSet } from "@/config/payments";
import { PROVIDER_NAMES, type PaymentProvider } from "@/config/payment-providers";
import { formatDate } from "@/lib/utils";
import { requirePageAccess } from "@/lib/server/auth";
import { getActiveTenant } from "@/lib/server/tenant";
import { getSiteConfig } from "@/lib/server/site-config";
import { LIVE_SUBSCRIPTION, listPayments } from "@/lib/server/services/payment.service";
import { BuyButton } from "./BuyButton";
import { CancelButton } from "./CancelButton";

export const metadata: Metadata = { title: "Payments" };

const STATUS: Record<string, { label: string; tone: "success" | "warning" | "destructive" | "neutral" }> = {
  pending: { label: "Waiting for payment", tone: "neutral" },
  paid: { label: "Paid", tone: "success" },
  active: { label: "Active", tone: "success" },
  ending: { label: "Ends after this month", tone: "neutral" },
  past_due: { label: "Card did not work", tone: "warning" },
  canceled: { label: "Ended", tone: "neutral" },
  failed: { label: "Not paid", tone: "destructive" },
};

const planName = (id: string) => PLANS.find((plan) => plan.id === id)?.name ?? id;

const money = (amount: number, currency: string) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: currency === "IDR" ? 0 : 2 }).format(
    currency === "IDR" ? amount : amount / 100
  );

/** Plans and the payments of the tenant. The provider is chosen in the site settings. */
export default async function BillingPage({ searchParams }: { searchParams: Promise<{ paid?: string }> }) {
  const user = await requirePageAccess("/dashboard/samples/billing");
  const [{ paymentProvider }, params] = await Promise.all([getSiteConfig(), searchParams]);
  const tenant = await getActiveTenant(user);
  const payments = await listPayments(tenant.id);
  const provider = paymentProvider === "none" ? null : (paymentProvider as PaymentProvider);
  const ready = provider !== null && providerKeysSet(provider);

  return (
    <Page width="regular" title="Payments" description={provider ? `Paying with ${PROVIDER_NAMES[provider]}.` : "Payments are off."}>
      {params.paid === "1" && <Callout className="mb-4">Thank you. The payment shows here once the provider confirms it.</Callout>}
      {params.paid === "0" && <Callout variant="destructive" className="mb-4">The payment was not finished.</Callout>}
      {!ready && (
        <Callout className="mb-4">
          {provider
            ? `The keys of ${PROVIDER_NAMES[provider]} are not set in the environment. See docs/guide/payments.md.`
            : "No payment provider is chosen. An admin picks one in the site settings."}
        </Callout>
      )}
      <ContentSection title="Plans">
        <ul className="grid gap-4 sm:grid-cols-2">
          {PLANS.map((plan) => {
            const blocked = provider === "xendit" && plan.mode === "subscription";
            const price = provider === "xendit" ? money(plan.idr, "IDR") : money(plan.usd, "USD");
            return (
              <li key={plan.id} className="grid gap-3 rounded-lg border p-5">
                <div>
                  <h3 className="font-semibold">{plan.name}</h3>
                  <p className="text-muted-foreground">{plan.description}</p>
                </div>
                <p className="text-2xl font-semibold tabular-nums">
                  {price}
                  {plan.mode === "subscription" && <span className="text-sm font-normal text-muted-foreground"> / month</span>}
                </p>
                {blocked && <p className="text-sm text-muted-foreground">Not with Xendit. Only Stripe takes repeats.</p>}
                <div>
                  <BuyButton planId={plan.id} disabled={!ready || blocked} />
                </div>
              </li>
            );
          })}
        </ul>
      </ContentSection>
      <ContentSection title="Payments of your tenant">
        {payments.length === 0 ? (
          <p className="text-muted-foreground">No payment yet.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Provider</TableHead>
                <TableHead><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell>{formatDate(payment.createdAt)}</TableCell>
                  <TableCell>{planName(payment.planId)}</TableCell>
                  <TableCell>
                    <Status tone={(STATUS[payment.status] ?? STATUS.pending).tone}>{(STATUS[payment.status] ?? STATUS.pending).label}</Status>
                  </TableCell>
                  <TableCell>{money(payment.amount, payment.currency)}</TableCell>
                  <TableCell>{PROVIDER_NAMES[payment.provider as PaymentProvider] ?? payment.provider}</TableCell>
                  <TableCell className="text-right">
                    {LIVE_SUBSCRIPTION.includes(payment.status) && <CancelButton paymentId={payment.id} planName={planName(payment.planId)} />}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </ContentSection>
    </Page>
  );
}
