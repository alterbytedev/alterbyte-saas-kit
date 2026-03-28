"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { resendVerificationEmail } from "@/lib/server/auth-actions";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

export function VerifyEmailActions() {
  const router = useRouter();
  const [resendLoading, setResendLoading] = useState(false);
  const [signOutLoading, setSignOutLoading] = useState(false);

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

  const handleSignOut = async () => {
    setSignOutLoading(true);
    try {
      const res = await fetch("/api/auth/sign-out", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      if (!res.ok) {
        toast.error("Could not sign out. Please try again.");
        return;
      }
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Could not sign out. Please try again.");
    } finally {
      setSignOutLoading(false);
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
        onClick={handleSignOut}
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
