"use client";

import { useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { toast } from "sonner";
import { explainError } from "@/lib/browser-errors";
import type { ActionResult } from "@/lib/forms";

/**
 * Runs a server action from a button, switch or menu. Shows its `error`, or
 * `success` when it worked. A lost connection becomes a message too, instead of
 * replacing the whole page with the error screen. Stays busy until `onSuccess` is done. Forms use `Form`, and
 * questions `ConfirmDialog`: those do the same.
 */
export function useServerAction() {
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<ActionResult>, success?: string, onSuccess?: () => unknown) {
    startTransition(async () => {
      try {
        const result = await action();
        if (result?.error) return void toast.error(result.error);
        if (success) toast.success(success);
        await onSuccess?.();
      } catch (error) {
        unstable_rethrow(error); // A redirect is not an error.
        toast.error(explainError(error));
      }
    });
  }

  return { run, pending };
}
