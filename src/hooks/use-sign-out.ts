"use client";

import { useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { toast } from "sonner";
import { explainError } from "@/lib/browser-errors";
import { signOut as signOutAction } from "@/lib/server/auth-actions";

/** Signs the user out and opens /login. `isPending` covers the whole navigation. */
export function useSignOut() {
  const [isPending, startTransition] = useTransition();

  function signOut() {
    startTransition(async () => {
      try {
        await signOutAction();
      } catch (error) {
        unstable_rethrow(error); // The redirect to /login is not an error.
        toast.error(explainError(error));
      }
    });
  }

  return { signOut, isPending };
}
