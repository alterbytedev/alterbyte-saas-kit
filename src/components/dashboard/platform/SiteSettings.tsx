"use client";

import { useOptimistic } from "react";
import { SettingsRow, SettingsSection } from "@/components/layout/SettingsSection";
import { NativeSelect, NativeSelectOption, Status, Switch } from "@/components/ui";
import { useServerAction } from "@/hooks";
import { updateSiteConfig } from "@/lib/server/platform-actions";
import { getTenantWords } from "@/lib/tenant-words";
import type { SiteConfig } from "@/lib/types";
import { NEW_USER_ROLES, PAYMENT_PROVIDERS } from "@/lib/validation/site-config";
import { PROVIDER_NAMES, type PaymentProvider } from "@/config/payment-providers";

/** Add a row here to show another on/off setting. */
const getSettings = ({ multiTenant }: SiteConfig) =>
  [
    {
      field: "signupEnabled",
      title: "User signups",
      description: multiTenant
        ? "Anyone can create an account, and then waits for an invitation to a tenant. When closed, only invited people can."
        : "Anyone can create an account and see what is in the app. When closed, only invited people can.",
      on: "Open",
      off: "Closed",
    },
    {
      field: "forgotPasswordEnabled",
      title: "Password reset by email",
      description: "Users can request a reset link from the sign-in page.",
      on: "Enabled",
      off: "Disabled",
    },
    {
      field: "twoFactorEnabled",
      title: "Second step at sign-in",
      description: "People can add an app code after their password. Off: nobody can add one; those who have one keep it.",
      on: "Allowed",
      off: "Off",
    },
    {
      field: "passkeyEnabled",
      title: "Passkeys",
      description: "People can add a passkey and sign in with it, without a password.",
      on: "Allowed",
      off: "Off",
    },
  ] as const;

type Values = Pick<
  SiteConfig,
  "signupEnabled" | "forgotPasswordEnabled" | "newUserRole" | "twoFactorEnabled" | "passkeyEnabled" | "paymentProvider"
>;

export function SiteSettings({ siteConfig, keysSet }: { siteConfig: SiteConfig; keysSet: Record<PaymentProvider, boolean> }) {
  const { signupEnabled, forgotPasswordEnabled, newUserRole, multiTenant, twoFactorEnabled, passkeyEnabled, paymentProvider } = siteConfig;
  const [values, setValues] = useOptimistic<Values>({
    signupEnabled,
    forgotPasswordEnabled,
    newUserRole,
    twoFactorEnabled,
    passkeyEnabled,
    paymentProvider,
  });
  const { run, pending } = useServerAction();
  const { roles } = getTenantWords(multiTenant);

  function save(change: Partial<Values>) {
    run(() => {
      const next = { ...values, ...change };
      setValues(next);
      const formData = new FormData();
      Object.entries(next).forEach(([field, value]) => formData.set(field, String(value)));
      return updateSiteConfig(formData);
    }, "Configuration updated");
  }

  return (
    <>
      <SettingsSection title="Accounts" description="How people get in.">
        {getSettings(siteConfig).map(({ field, title, description, on, off }) => (
          <SettingsRow key={field} title={title} description={description}>
            <span className="max-sm:hidden">
              <Status tone={values[field] ? "success" : "neutral"}>{values[field] ? on : off}</Status>
            </span>
            <Switch
              aria-label={title}
              checked={values[field]}
              onCheckedChange={(checked) => save({ [field]: checked })}
              disabled={pending}
            />
          </SettingsRow>
        ))}
        {!multiTenant && (
          <SettingsRow title="Role of new people" description="For whoever signs up. An invitation decides its own role.">
            <NativeSelect
              aria-label="Role of new people"
              value={values.newUserRole}
              disabled={pending}
              onChange={(event) => save({ newUserRole: event.target.value })}
            >
              {NEW_USER_ROLES.map((role) => (
                <NativeSelectOption key={role} value={role}>
                  {roles[role]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </SettingsRow>
        )}
      </SettingsSection>
      <SettingsSection title="Payments" description="Who takes the money of your customers.">
        <SettingsRow
          title="Payment provider"
          description={
            values.paymentProvider === "none"
              ? "Nothing is charged. Pick Stripe for cards abroad, or Xendit for rupiah in Indonesia. Keys go in the environment."
              : values.paymentProvider === "xendit"
                ? "Rupiah, one-time payments. Keys: XENDIT_SECRET_KEY and XENDIT_CALLBACK_TOKEN."
                : "Dollars, one-time payments and subscriptions. Keys: STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET."
          }
        >
          <span className="max-sm:hidden">
            {values.paymentProvider !== "none" && (
              <Status tone={keysSet[values.paymentProvider as PaymentProvider] ? "success" : "warning"}>
                {keysSet[values.paymentProvider as PaymentProvider] ? "Keys set" : "Keys missing"}
              </Status>
            )}
          </span>
          <NativeSelect
            aria-label="Payment provider"
            value={values.paymentProvider}
            disabled={pending}
            onChange={(event) => save({ paymentProvider: event.target.value })}
          >
            {PAYMENT_PROVIDERS.map((provider) => (
              <NativeSelectOption key={provider} value={provider}>
                {provider === "none" ? "None" : PROVIDER_NAMES[provider]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </SettingsRow>
      </SettingsSection>
    </>
  );
}
