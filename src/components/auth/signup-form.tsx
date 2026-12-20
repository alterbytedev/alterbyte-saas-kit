"use client";

import { signup } from "@/lib/server/auth-actions";
import { signupSchema } from "@/lib/validation/user";
import { Form, FormField, Input, SubmitButton } from "@/components/ui";

export function SignupForm() {
  return (
    <Form schema={signupSchema} action={signup} className="space-y-4">
      <FormField name="email" label="Email">
        <Input type="email" placeholder="you@example.com" autoComplete="email" />
      </FormField>
      <FormField name="password" label="Password" hint="Must be at least 8 characters">
        <Input type="password" autoComplete="new-password" />
      </FormField>
      <SubmitButton className="w-full">Create account</SubmitButton>
    </Form>
  );
}
