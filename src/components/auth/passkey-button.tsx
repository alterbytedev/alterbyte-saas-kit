"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { getPathAfterLogin } from "@/config/auth-paths";
import { Button, Callout } from "@/components/ui";

/** Signs in with a passkey of this device. The passkey is the second step, so none is asked for here. */
export function PasskeyButton({ callbackUrl }: { callbackUrl?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function signIn() {
    setPending(true);
    setError(null);
    const { error: failure } = await authClient.signIn.passkey();
    setPending(false);
    if (failure) {
      setError(failure.message || "Could not sign in with a passkey. Try again or use your password.");
      return;
    }
    router.push(getPathAfterLogin(callbackUrl));
    router.refresh();
  }

  return (
    <div className="mb-4 space-y-4">
      {error && <Callout variant="destructive">{error}</Callout>}
      <Button type="button" variant="outline" className="w-full" disabled={pending} onClick={signIn}>
        Sign in with a passkey
      </Button>
    </div>
  );
}
