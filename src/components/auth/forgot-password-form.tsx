"use client";

import { useActionState } from "react";
import { requestPasswordReset } from "@/lib/server/auth-actions";
import { Button, Input, Label } from "@/components/ui";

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
      {state?.error && (
        <p className="text-sm text-destructive">{state.error}</p>
      )}
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          placeholder="you@example.com"
          required
          autoComplete="email"
        />
      </div>
      <Button type="submit" className="w-full">
        Send reset link
      </Button>
    </form>
  );
}
