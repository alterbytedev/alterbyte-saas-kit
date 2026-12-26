"use client";

import { Button } from "@/components/ui";
import { useDismissed } from "@/hooks/use-dismissed";

/** Tells the person which cookies the site sets, once. A site that adds tracking needs a real choice instead of this line. */
export function CookieNotice() {
  const [dismissed, dismiss] = useDismissed("cookie-notice");
  if (dismissed) return null;
  return (
    <div role="region" aria-label="Cookies" className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-xl flex-col gap-3 rounded-lg border bg-background p-4 shadow-lg sm:flex-row sm:items-center">
      <p className="flex-1 text-sm text-muted-foreground">
        We only set cookies the site needs: to keep you signed in and to remember your language. No ads, no tracking.
      </p>
      <Button type="button" size="sm" onClick={dismiss}>
        OK
      </Button>
    </div>
  );
}
