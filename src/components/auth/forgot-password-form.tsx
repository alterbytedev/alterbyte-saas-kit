"use client";

import { useState } from "react";
import { requestPasswordReset } from "@/lib/server/auth-actions";
import { forgotPasswordRequestSchema } from "@/lib/validation/user";
import { Form, FormField, Input, SubmitButton } from "@/components/ui";

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <p className="text-sm text-muted-foreground" role="status">
        If this email exists in our system, check your email for the reset link.
      </p>
    );
  }

  return (
    <Form
      schema={forgotPasswordRequestSchema}
      action={requestPasswordReset}
      onSuccess={() => setSent(true)}
      className="space-y-4"
    >
      <FormField name="email" label="Email">
        <Input type="email" placeholder="you@example.com" autoComplete="email" />
      </FormField>
      <SubmitButton className="w-full">Send reset link</SubmitButton>
    </Form>
  );
}
