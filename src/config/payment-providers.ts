/** The providers an admin can choose in the site settings. Safe for the browser: no keys here. */
export const PAYMENT_PROVIDER_IDS = ["stripe", "xendit"] as const;
export type PaymentProvider = (typeof PAYMENT_PROVIDER_IDS)[number];

export const PROVIDER_NAMES: Record<PaymentProvider, string> = { stripe: "Stripe", xendit: "Xendit" };
