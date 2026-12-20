"use client";

import { useState } from "react";
import { resendVerificationEmail } from "@/lib/server/auth-actions";
import { useSignOut } from "@/hooks/use-sign-out";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

export function VerifyEmailActions() {
  const { signOut, isPending: signOutLoading } = useSignOut();
  const [resendLoading, setResendLoading] = useState(false);

  const handleResend = async () => {
    setResendLoading(true);
    try {
      const result = await resendVerificationEmail();
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Verification email sent!");
      }
    } catch {
      toast.error("An error occurred. Please try again.");
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
      <Button
        type="button"
        className="w-full sm:w-auto"
        onClick={handleResend}
        disabled={resendLoading || signOutLoading}
      >
        {resendLoading ? (
          <>
            <Loader2 className="mr-2 size-4 animate-spin" />
            Sending…
          </>
        ) : (
          "Resend email"
        )}
      </Button>
      <Button
        type="button"
        variant="outline"
        className="w-full sm:w-auto"
        onClick={signOut}
        disabled={resendLoading || signOutLoading}
      >
        {signOutLoading ? (
          <>
            <Loader2 className="mr-2 size-4 animate-spin" />
            Signing out…
          </>
        ) : (
          "Sign out"
        )}
      </Button>
    </div>
  );
}
