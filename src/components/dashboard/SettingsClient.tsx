"use client";

import { useActionState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, FormError, FormField, Input, SubmitButton } from "@/components/ui";
import { changePassword } from "@/lib/server/auth-actions";

export function SettingsClient() {
  const [state, action] = useActionState(changePassword, undefined);

  return (
    <Card className="max-w-lg">
      <CardHeader>
        <CardTitle>Change password</CardTitle>
        <CardDescription>
          Update your password. You will need your current password to confirm.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-4">
          <FormField id="current-password" label="Current password">
            <Input
              id="current-password"
              name="currentPassword"
              type="password"
              placeholder="••••••••"
              required
            />
          </FormField>
          <FormField id="new-password" label="New password">
            <Input
              id="new-password"
              name="newPassword"
              type="password"
              placeholder="••••••••"
              minLength={8}
              required
            />
          </FormField>
          <FormField id="confirm-password" label="Confirm new password">
            <Input
              id="confirm-password"
              name="confirmPassword"
              type="password"
              placeholder="••••••••"
              minLength={8}
              required
            />
          </FormField>
          <FormError message={state?.error} />
          {state?.success && (
            <p className="text-sm text-muted-foreground">Password updated successfully.</p>
          )}
          <SubmitButton>Update password</SubmitButton>
        </form>
      </CardContent>
    </Card>
  );
}
