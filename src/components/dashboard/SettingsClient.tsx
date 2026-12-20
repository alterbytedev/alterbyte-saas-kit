"use client";

import { useActionState } from "react";
import { ContentSection } from "@/components/layout/ContentSection";
import { FormError, FormField, Input, SubmitButton } from "@/components/ui";
import { changePassword } from "@/lib/server/auth-actions";

export function SettingsClient() {
  const [state, action] = useActionState(changePassword, undefined);

  return (
    <ContentSection
      title="Change password"
      description="You need your current password to confirm."
    >
      <form action={action} className="max-w-sm space-y-4">
        <FormField id="current-password" label="Current password">
          <Input
            id="current-password"
            name="currentPassword"
            type="password"
            required
          />
        </FormField>
        <FormField id="new-password" label="New password">
          <Input
            id="new-password"
            name="newPassword"
            type="password"
            minLength={8}
            required
          />
        </FormField>
        <FormField id="confirm-password" label="Confirm new password">
          <Input
            id="confirm-password"
            name="confirmPassword"
            type="password"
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
    </ContentSection>
  );
}
