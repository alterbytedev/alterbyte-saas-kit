"use client";

import { useOptimistic } from "react";
import { NativeSelect, NativeSelectOption, Status, Switch } from "@/components/ui";
import { useServerAction } from "@/hooks";
import { updateSiteConfig } from "@/lib/server/platform-actions";
import { getTenantWords } from "@/lib/tenant-words";
import type { SiteConfig } from "@/lib/types";
import { NEW_USER_ROLES } from "@/lib/validation/site-config";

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
  ] as const;

type Values = Pick<SiteConfig, "signupEnabled" | "forgotPasswordEnabled" | "newUserRole">;

export function SiteSettings({ siteConfig }: { siteConfig: SiteConfig }) {
  const { signupEnabled, forgotPasswordEnabled, newUserRole, multiTenant } = siteConfig;
  const [values, setValues] = useOptimistic<Values>({ signupEnabled, forgotPasswordEnabled, newUserRole });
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
    <div className="divide-y divide-border rounded-lg border border-border">
      {getSettings(siteConfig).map(({ field, title, description, on, off }) => (
        <div key={field} className="flex items-center gap-4 px-4 py-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-medium">{title}</h2>
            <p className="text-muted-foreground">{description}</p>
          </div>
          <span className="max-sm:hidden">
            <Status tone={values[field] ? "success" : "neutral"}>
              {values[field] ? on : off}
            </Status>
          </span>
          <Switch
            aria-label={title}
            checked={values[field]}
            onCheckedChange={(checked) => save({ [field]: checked })}
            disabled={pending}
          />
        </div>
      ))}
      {!multiTenant && (
        <div className="flex items-center gap-4 px-4 py-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-medium">Role of new people</h2>
            <p className="text-muted-foreground">For whoever signs up. An invitation decides its own role.</p>
          </div>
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
        </div>
      )}
    </div>
  );
}
