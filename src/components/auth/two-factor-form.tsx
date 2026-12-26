"use client";

import { verifyTwoFactor } from "@/lib/server/auth-actions";
import { twoFactorCodeSchema } from "@/lib/validation/user";
import { Form, FormField, Input, SubmitButton } from "@/components/ui";

/** Asks for the code of the authenticator app, or a backup code. */
export function TwoFactorForm({ callbackUrl }: { callbackUrl?: string }) {
  return (
    <Form schema={twoFactorCodeSchema} action={verifyTwoFactor} className="space-y-4">
      {callbackUrl && <input type="hidden" name="callbackUrl" value={callbackUrl} />}
      <FormField name="code" label="Code">
        <Input inputMode="text" autoComplete="one-time-code" autoFocus placeholder="123456" />
      </FormField>
      <SubmitButton className="w-full">Check code</SubmitButton>
    </Form>
  );
}
