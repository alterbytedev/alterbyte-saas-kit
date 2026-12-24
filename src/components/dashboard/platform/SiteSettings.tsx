"use client";

import { useOptimistic } from "react";
import { Status, Switch } from "@/components/ui";
import { useServerAction } from "@/hooks";
import { updateSiteConfig } from "@/lib/server/platform-actions";
import type { SiteConfig } from "@/lib/types";

interface SiteSettingsProps {
  siteConfig: SiteConfig;
}

/** Add a row here to show another on/off setting. */
const settings = [
  {
    field: "signupEnabled",
    title: "User signups",
    description: "Anyone can create an account, and then waits for an invitation to a tenant. When closed, only invited people can.",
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

type SettingField = (typeof settings)[number]["field"];

export function SiteSettings({ siteConfig }: SiteSettingsProps) {
  const [values, setValues] = useOptimistic<Record<SettingField, boolean>>({
    signupEnabled: siteConfig.signupEnabled ?? false,
    forgotPasswordEnabled: siteConfig.forgotPasswordEnabled ?? false,
  });
  const { run, pending } = useServerAction();

  function toggle(field: SettingField, checked: boolean) {
    run(() => {
      const next = { ...values, [field]: checked };
      setValues(next);

      const formData = new FormData();
      for (const setting of settings) {
        formData.set(setting.field, String(next[setting.field]));
      }
      return updateSiteConfig(formData);
    }, "Configuration updated");
  }

  return (
    <div className="divide-y divide-border rounded-lg border border-border">
      {settings.map(({ field, title, description, on, off }) => (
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
            onCheckedChange={(checked) => toggle(field, checked)}
            disabled={pending}
          />
        </div>
      ))}
    </div>
  );
}
