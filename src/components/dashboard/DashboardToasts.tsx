"use client";

import { useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { toast } from "sonner";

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
      toast.error(error);
      const newParams = new URLSearchParams(searchParams.toString());
      newParams.delete("error");
      router.replace(`/dashboard${newParams.toString() ? `?${newParams.toString()}` : ""}`);
    }
  }, [searchParams, router]);

  return null;
}
