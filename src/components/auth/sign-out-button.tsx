"use client";

import { Button } from "@/components/ui/button";
import { useSignOut } from "@/hooks/use-sign-out";

export function SignOutButton() {
  const { signOut, isPending } = useSignOut();
  return (
    <Button variant="outline" size="sm" className="shrink-0" onClick={signOut} loading={isPending}>
      Sign out
    </Button>
  );
}
