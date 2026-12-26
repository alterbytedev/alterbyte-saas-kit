"use client";

import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui";

const KEY = "cookie-notice";
const EVENT = "cookie-notice-change";

/** Tells the person which cookies the site sets, once. The site sets only the one that keeps you signed in. */
export function CookieNotice() {
  const seen = useSyncExternalStore(
    (notify) => {
      window.addEventListener(EVENT, notify);
      return () => window.removeEventListener(EVENT, notify);
    },
    () => window.localStorage.getItem(KEY) === "seen",
    () => true,
  );
  if (seen) return null;
  return (
    <div role="region" aria-label="Cookies" className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-xl flex-col gap-3 rounded-lg border bg-background p-4 shadow-lg sm:flex-row sm:items-center">
      <p className="flex-1 text-sm text-muted-foreground">
        We set one cookie: the one that keeps you signed in. No ads and no tracking cookies.
      </p>
      <Button
        type="button"
        size="sm"
        onClick={() => {
          window.localStorage.setItem(KEY, "seen");
          window.dispatchEvent(new Event(EVENT));
        }}
      >
        OK
      </Button>
    </div>
  );
}
