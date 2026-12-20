"use client";

import { login } from "@/lib/server/auth-actions";
import { loginSchema } from "@/lib/validation/user";
import { Form, FormField, Input, Link, SubmitButton } from "@/components/ui";

interface LoginFormProps {
  showForgotPassword?: boolean;
}

export function LoginForm({ showForgotPassword }: LoginFormProps) {
  return (
    <Form schema={loginSchema} action={login} className="space-y-4">
      <FormField name="email" label="Email">
        <Input type="email" placeholder="you@example.com" autoComplete="email" />
      </FormField>
      <FormField
        name="password"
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
        <Input type="password" autoComplete="current-password" />
      </FormField>
      <SubmitButton className="w-full">Sign in</SubmitButton>
    </Form>
  );
}
