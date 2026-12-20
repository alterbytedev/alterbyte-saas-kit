"use client";

import { resetPasswordWithToken } from "@/lib/server/auth-actions";
import { resetPasswordWithTokenSchema } from "@/lib/validation/user";
import { Form, FormField, Input, SubmitButton } from "@/components/ui";

interface ResetPasswordFormProps {
  token: string;
}

export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  return (
    <Form schema={resetPasswordWithTokenSchema} action={resetPasswordWithToken} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <FormField name="newPassword" label="New password">
        <Input type="password" autoComplete="new-password" />
      </FormField>
      <FormField name="confirmPassword" label="Confirm new password">
        <Input type="password" autoComplete="new-password" />
      </FormField>
      <SubmitButton className="w-full">Update password</SubmitButton>
    </Form>
  );
}
