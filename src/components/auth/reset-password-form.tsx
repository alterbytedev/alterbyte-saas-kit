"use client";

import { useActionState } from "react";
import { resetPasswordWithToken } from "@/lib/server/auth-actions";
import { FormError, FormField, Input, SubmitButton } from "@/components/ui";

interface ResetPasswordFormProps {
  token: string;
}

export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const [state, formAction] = useActionState(resetPasswordWithToken, undefined);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <FormError message={state?.error} />
      <FormField id="newPassword" label="New password">
        <Input
          id="newPassword"
          name="newPassword"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
        />
      </FormField>
      <FormField id="confirmPassword" label="Confirm new password">
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
        />
      </FormField>
      <SubmitButton className="w-full">
        Update password
      </SubmitButton>
    </form>
  );
}
