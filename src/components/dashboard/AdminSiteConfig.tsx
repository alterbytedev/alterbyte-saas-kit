"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import {
  Badge,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Switch,
} from "@/components/ui";
import { updateSiteConfig } from "@/lib/server/admin-actions";
import type { SiteConfig } from "@/lib/types";

interface AdminSiteConfigProps {
  siteConfig: SiteConfig;
}

/** Add a row here to show another on/off setting. */
const settings = [
  {
    field: "signupEnabled",
    title: "User Signups",
    description: "Allow new users to create accounts on the platform.",
    on: "Signups are open",
    off: "Signups are closed",
  },
  {
    field: "forgotPasswordEnabled",
    title: "Forgot Password",
    description: "Allow users to request a password reset email.",
    on: "Password reset enabled",
    off: "Password reset disabled",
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
    <div className="grid gap-4 lg:grid-cols-2">
      {settings.map(({ field, title, description, on, off }) => (
        <Card key={field}>
          <CardHeader>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
            <CardAction>
              <Switch
                aria-label={title}
                checked={values[field]}
                onCheckedChange={(checked) => toggle(field, checked)}
                disabled={isPending}
              />
            </CardAction>
          </CardHeader>
          <CardContent>
            <Badge variant={values[field] ? "success" : "secondary"}>
              {values[field] ? on : off}
            </Badge>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
