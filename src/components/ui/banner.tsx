"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

const EVENT = "banner-change";

/** Whether this person has closed the banner. Kept in this browser only. */
function useDismissed(id: string): [boolean, () => void] {
  const key = `banner:${id}`;
  const dismissed = useSyncExternalStore(
    (notify) => {
      window.addEventListener(EVENT, notify);
      return () => window.removeEventListener(EVENT, notify);
    },
    () => window.localStorage.getItem(key) === "closed",
    () => false,
  );
  return [
    dismissed,
    () => {
      window.localStorage.setItem(key, "closed");
      window.dispatchEvent(new Event(EVENT));
    },
  ];
}

/** A line above the page for news or a warning. Closing it hides it for good in this browser. */
export function Banner({ id, children, tone = "info" }: { id: string; children: ReactNode; tone?: "info" | "warning" }) {
  const [dismissed, dismiss] = useDismissed(id);
  if (dismissed) return null;
  return (
    <div
      role="status"
      className={cn(
        "flex items-center justify-between gap-4 px-4 py-2 text-sm",
        tone === "warning" ? "bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-100" : "bg-primary/10 text-foreground",
      )}
    >
      <div>{children}</div>
      <Button type="button" size="icon" variant="ghost" aria-label="Close" onClick={dismiss}>
        <X aria-hidden />
      </Button>
    </div>
  );
}
