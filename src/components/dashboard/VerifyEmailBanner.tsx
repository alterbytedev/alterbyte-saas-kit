"use client";

import { useState } from "react";
import { resendVerificationEmail } from "@/lib/server/auth-actions";
import { toast } from "sonner";
import { Button } from "../ui/button";
import { AlertCircle, Loader2 } from "lucide-react";

export function VerifyEmailBanner() {
  const [loading, setLoading] = useState(false);

  const handleResend = async () => {
    setLoading(true);
    try {
      const result = await resendVerificationEmail();
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Verification email sent!");
      }
    } catch (err) {
      toast.error("An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-yellow-50 border-b border-yellow-100 px-6 py-3">
      <div className="flex items-center justify-between max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <AlertCircle className="h-5 w-5 text-yellow-600" />
          <p className="text-sm font-medium text-yellow-800">
            Please verify your email address to unlock all features.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleResend}
          disabled={loading}
          className="bg-white border-yellow-200 text-yellow-800 hover:bg-yellow-100 hover:text-yellow-900 h-8 font-medium"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
              Sending...
            </>
          ) : (
            "Resend Email"
          )}
        </Button>
      </div>
    </div>
  );
}
