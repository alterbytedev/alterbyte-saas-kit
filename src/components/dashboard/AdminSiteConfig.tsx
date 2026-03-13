"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Label,
  Switch,
} from "@/components/ui";
import { updateSiteConfig } from "@/lib/server/admin-actions";
import type { SiteConfig } from "@/lib/types";

interface AdminSiteConfigProps {
  siteConfig: SiteConfig;
}

export function AdminSiteConfig({ siteConfig }: AdminSiteConfigProps) {
  const [state, action] = useActionState(updateSiteConfig, undefined);

  useEffect(() => {
    if (state && "success" in state && state.success) {
      toast.success("Configuration updated");
    }
  }, [state]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Dashboard Configuration</CardTitle>
        <CardDescription>
          Control global settings for the application.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <form
          id="config-form"
          action={action}
          className="flex items-center justify-between gap-4"
        >
          <div className="space-y-0.5">
            <Label htmlFor="signup-enabled">Allow new signups</Label>
            <p className="text-sm text-muted-foreground">
              When disabled, new users cannot create accounts.
            </p>
          </div>
          <input
            type="hidden"
            name="signupEnabled"
            defaultValue={siteConfig.signupEnabled ? "true" : "false"}
            id="signup-toggle-value"
          />
          <Switch
            id="signup-enabled"
            checked={siteConfig.signupEnabled ?? false}
            onCheckedChange={(checked) => {
              const form = document.getElementById("config-form");
              const input = document.getElementById(
                "signup-toggle-value"
              ) as HTMLInputElement;
              if (form && input) {
                input.value = checked ? "true" : "false";
                (form as HTMLFormElement).requestSubmit();
              }
            }}
          />
        </form>
        {state?.error && (
          <p className="text-sm text-destructive">{state.error}</p>
        )}
      </CardContent>
    </Card>
  );
}
