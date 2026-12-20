"use client";

import { useActionState } from "react";
import { login } from "@/lib/server/auth-actions";
import { FormError, FormField, Input, Link, SubmitButton } from "@/components/ui";

interface LoginFormProps {
  showForgotPassword?: boolean;
}

export function LoginForm({ showForgotPassword }: LoginFormProps) {
  const [state, formAction] = useActionState(login, undefined);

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
      <FormField
        id="password"
        label="Password"
        labelAction={
          showForgotPassword && (
            <Link
              href="/forgot-password"
              className="text-xs text-muted-foreground underline-offset-4 hover:underline"
            >
              Forgot password?
            </Link>
          )
        }
      >
        <Input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
        />
      </FormField>
      <SubmitButton className="w-full">
        Sign in
      </SubmitButton>
    </form>
  );
}
