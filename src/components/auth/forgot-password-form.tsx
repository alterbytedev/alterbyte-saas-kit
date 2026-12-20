"use client";

import { useActionState } from "react";
import { requestPasswordReset } from "@/lib/server/auth-actions";
import { FormError, FormField, Input, SubmitButton } from "@/components/ui";

export function ForgotPasswordForm() {
  const [state, formAction] = useActionState(requestPasswordReset, undefined);

  if (state?.success) {
    return (
      <p className="text-sm text-muted-foreground">
        If this email exists in our system, check your email for the reset link.
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <FormError message={state?.error} />
      <FormField id="email" label="Email">
        <Input
          id="email"
          name="email"
          type="email"
          placeholder="you@example.com"
          required
          autoComplete="email"
        />
      </FormField>
      <SubmitButton className="w-full">
        Send reset link
      </SubmitButton>
    </form>
  );
}
