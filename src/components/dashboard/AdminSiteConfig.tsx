"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import {
  Card,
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

export function AdminSiteConfig({ siteConfig }: AdminSiteConfigProps) {
  const [optimisticSignup, setOptimisticSignup] = useOptimistic(
    siteConfig.signupEnabled ?? false
  );
  const [optimisticForgot, setOptimisticForgot] = useOptimistic(
    siteConfig.forgotPasswordEnabled ?? false
  );
  const [isPending, startTransition] = useTransition();

  async function toggle(field: "signup" | "forgot", checked: boolean) {
    startTransition(async () => {
      if (field === "signup") setOptimisticSignup(checked);
      else setOptimisticForgot(checked);

      const formData = new FormData();
      formData.set(
        "signupEnabled",
        (field === "signup" ? checked : optimisticSignup) ? "true" : "false"
      );
      formData.set(
        "forgotPasswordEnabled",
        (field === "forgot" ? checked : optimisticForgot) ? "true" : "false"
      );

      const result = await updateSiteConfig(undefined, formData);
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Configuration updated");
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Site Configuration</h2>
        <p className="text-muted-foreground mt-1">Control global settings for the application.</p>
      </div>

      <div className="space-y-4">
        <Card className={optimisticSignup ? "border-green-200 bg-green-50/30" : "border-red-200 bg-red-50/30"}>
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <CardTitle className="text-base">User Signups</CardTitle>
                <CardDescription className="text-sm">
                  Allow new users to create accounts on the platform.
                </CardDescription>
              </div>
              <Switch
                id="signup-enabled"
                checked={optimisticSignup}
                onCheckedChange={(checked) => toggle("signup", checked)}
                disabled={isPending}
                className="mt-1"
              />
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${optimisticSignup ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${optimisticSignup ? "bg-green-500" : "bg-red-500"}`} />
              {optimisticSignup ? "Signups are open" : "Signups are closed"}
            </div>
          </CardContent>
        </Card>

        <Card className={optimisticForgot ? "border-green-200 bg-green-50/30" : "border-red-200 bg-red-50/30"}>
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <CardTitle className="text-base">Forgot Password</CardTitle>
                <CardDescription className="text-sm">
                  Allow users to request a password reset email.
                </CardDescription>
              </div>
              <Switch
                id="forgot-password-enabled"
                checked={optimisticForgot}
                onCheckedChange={(checked) => toggle("forgot", checked)}
                disabled={isPending}
                className="mt-1"
              />
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${optimisticForgot ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${optimisticForgot ? "bg-green-500" : "bg-red-500"}`} />
              {optimisticForgot ? "Password reset enabled" : "Password reset disabled"}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
