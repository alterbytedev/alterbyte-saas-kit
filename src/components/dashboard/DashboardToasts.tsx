"use client";

import { useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { toast } from "sonner";

const EXPIRED = "This link has expired or was used before. Ask for a new one.";
/** Codes that Better Auth adds to the address after a link from an email. */
const MESSAGES: Record<string, string> = { TOKEN_EXPIRED: EXPIRED, INVALID_TOKEN: EXPIRED };

export function DashboardToasts() {
  const searchParams = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    const verified = searchParams.get("verified");
    const error = searchParams.get("error");

    if (verified === "true") {
      // A link that is too old comes back with both.
      if (!error) toast.success("Email verified successfully!");
      // Remove query params
      const newParams = new URLSearchParams(searchParams.toString());
      newParams.delete("verified");
      router.replace(`/dashboard${newParams.toString() ? `?${newParams.toString()}` : ""}`);
    }

    if (error) {
      // The text comes from the address, so it is never shown as it is.
      toast.error(MESSAGES[error] ?? "Something went wrong with that link. Try again.");
      const newParams = new URLSearchParams(searchParams.toString());
      newParams.delete("error");
      router.replace(`/dashboard${newParams.toString() ? `?${newParams.toString()}` : ""}`);
    }
  }, [searchParams, router]);

  return null;
}
