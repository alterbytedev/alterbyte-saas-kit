"use client";

import { Button } from "@/components/ui/button";
import { useServerAction } from "@/hooks";
import { useSignOut } from "@/hooks/use-sign-out";
import { resendVerificationEmail } from "@/lib/server/auth-actions";

export function VerifyEmailActions() {
  const { signOut, isPending: signingOut } = useSignOut();
  const { run, pending: sending } = useServerAction();

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
      <Button
        className="w-full sm:w-auto"
        onClick={() => run(resendVerificationEmail, "Verification email sent!")}
        loading={sending}
        disabled={signingOut}
      >
        Resend email
      </Button>
      <Button
        variant="outline"
        className="w-full sm:w-auto"
        onClick={signOut}
        loading={signingOut}
        disabled={sending}
      >
        Sign out
      </Button>
    </div>
  );
}
