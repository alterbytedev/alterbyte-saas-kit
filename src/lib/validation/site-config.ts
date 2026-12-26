import { z } from "zod";
import { PAYMENT_PROVIDER_IDS } from "@/config/payment-providers";

/** An admin is always chosen by a person, never given to whoever signs up. */
export const NEW_USER_ROLES = ["viewer", "operator"] as const;

/** "none" first: nothing is charged until an admin picks a provider. */
export const PAYMENT_PROVIDERS = ["none", ...PAYMENT_PROVIDER_IDS] as const;

export const updateSiteConfigSchema = z.object({
  signupEnabled: z.boolean(),
  forgotPasswordEnabled: z.boolean(),
  newUserRole: z.enum(NEW_USER_ROLES, "Choose a role"),
  twoFactorEnabled: z.boolean(),
  passkeyEnabled: z.boolean(),
  paymentProvider: z.enum(PAYMENT_PROVIDERS, "Choose a payment provider"),
});
