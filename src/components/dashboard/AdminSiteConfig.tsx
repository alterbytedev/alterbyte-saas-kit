"use client";

import { useActionState, useEffect, useState } from "react";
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
  const [signupEnabled, setSignupEnabled] = useState(siteConfig.signupEnabled ?? false);
  const [forgotEnabled, setForgotEnabled] = useState(siteConfig.forgotPasswordEnabled ?? false);

  useEffect(() => {
    if (state && "success" in state && state.success) {
      toast.success("Configuration updated");
    }
  }, [state]);

  function submitWithSignup(checked: boolean) {
    setSignupEnabled(checked);
    const form = document.getElementById("config-form") as HTMLFormElement | null;
    const signupInput = document.getElementById("signup-toggle-value") as HTMLInputElement | null;
    const forgotInput = document.getElementById("forgot-toggle-value") as HTMLInputElement | null;
    if (form && signupInput && forgotInput) {
      signupInput.value = checked ? "true" : "false";
      forgotInput.value = forgotEnabled ? "true" : "false";
      form.requestSubmit();
    }
  }

  function submitWithForgotPassword(checked: boolean) {
    setForgotEnabled(checked);
    const form = document.getElementById("config-form") as HTMLFormElement | null;
    const signupInput = document.getElementById("signup-toggle-value") as HTMLInputElement | null;
    const forgotInput = document.getElementById("forgot-toggle-value") as HTMLInputElement | null;
    if (form && signupInput && forgotInput) {
      forgotInput.value = checked ? "true" : "false";
      signupInput.value = signupEnabled ? "true" : "false";
      form.requestSubmit();
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Dashboard Configuration</CardTitle>
        <CardDescription>
          Control global settings for the application.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <form id="config-form" action={action} className="space-y-6">
          <input type="hidden" name="signupEnabled" defaultValue={siteConfig.signupEnabled ? "true" : "false"} id="signup-toggle-value" />
          <input type="hidden" name="forgotPasswordEnabled" defaultValue={siteConfig.forgotPasswordEnabled ? "true" : "false"} id="forgot-toggle-value" />
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <Label htmlFor="signup-enabled">Allow new signups</Label>
              <p className="text-sm text-muted-foreground">
                When disabled, new users cannot create accounts.
              </p>
            </div>
            <Switch
              id="signup-enabled"
              checked={signupEnabled}
              onCheckedChange={submitWithSignup}
            />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <Label htmlFor="forgot-password-enabled">Forgot password</Label>
              <p className="text-sm text-muted-foreground">
                When disabled, users cannot request password reset emails.
              </p>
            </div>
            <Switch
              id="forgot-password-enabled"
              checked={forgotEnabled}
              onCheckedChange={submitWithForgotPassword}
            />
          </div>
        </form>
        {state?.error && (
          <p className="text-sm text-destructive">{state.error}</p>
        )}
      </CardContent>
    </Card>
  );
}
