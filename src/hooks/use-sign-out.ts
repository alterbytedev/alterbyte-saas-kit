"use client";

import { signOut as signOutAction } from "@/lib/server/auth-actions";
import { useServerAction } from "./use-server-action";

/** Signs the user out and opens /login. `isPending` covers the whole navigation. */
export function useSignOut() {
  const { run, pending } = useServerAction();
  return { signOut: () => run(signOutAction), isPending: pending };
}
