"use client";

import { useActionState } from "react";
import { signup } from "@/lib/server/auth-actions";
import { FormError, FormField, Input, SubmitButton } from "@/components/ui";

export function SignupForm() {
  const [state, formAction] = useActionState(signup, undefined);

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
      <FormField id="password" label="Password" hint="Must be at least 8 characters">
        <Input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="new-password"
          minLength={8}
        />
      </FormField>
      <SubmitButton className="w-full">
        Create account
      </SubmitButton>
    </form>
  );
}
