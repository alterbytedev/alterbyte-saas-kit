"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { Status, Switch } from "@/components/ui";
import { updateSiteConfig } from "@/lib/server/admin-actions";
import type { SiteConfig } from "@/lib/types";

interface AdminSiteConfigProps {
  siteConfig: SiteConfig;
}

/** Add a row here to show another on/off setting. */
const settings = [
  {
    field: "signupEnabled",
    title: "User signups",
    description: "Anyone can create an account from the sign-up page.",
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

export function AdminSiteConfig({ siteConfig }: AdminSiteConfigProps) {
  const [values, setValues] = useOptimistic<Record<SettingField, boolean>>({
    signupEnabled: siteConfig.signupEnabled ?? false,
    forgotPasswordEnabled: siteConfig.forgotPasswordEnabled ?? false,
  });
  const [isPending, startTransition] = useTransition();

  function toggle(field: SettingField, checked: boolean) {
    startTransition(async () => {
      const next = { ...values, [field]: checked };
      setValues(next);

      const formData = new FormData();
      for (const setting of settings) {
        formData.set(setting.field, String(next[setting.field]));
      }
      const result = await updateSiteConfig(undefined, formData);
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Configuration updated");
    });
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
            disabled={isPending}
          />
        </div>
      ))}
    </div>
  );
}
