"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { reportBrowserError } from "@/lib/browser-errors";

const SIGN_OUT_ERROR = "Could not sign out. Please try again.";

/** Signs the user out and opens /login. `isPending` covers the whole navigation. */
export function useSignOut() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function signOut() {
    startTransition(async () => {
      try {
        const res = await fetch("/api/auth/sign-out", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: "{}",
        });
        if (!res.ok) {
          toast.error(SIGN_OUT_ERROR);
          return;
        }
      } catch (error) {
        reportBrowserError(error);
        toast.error(SIGN_OUT_ERROR);
        return;
      }
      // State updates after an await need their own transition.
      startTransition(() => {
        router.push("/login");
        router.refresh();
      });
    });
  }

  return { signOut, isPending };
}
