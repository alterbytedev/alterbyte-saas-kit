"use client";

import { useSyncExternalStore } from "react";

const EVENT = "dismissed-change";

/** Closed on this page, also in a browser that does not let the site save anything. */
const closed = new Set<string>();

function isDismissed(key: string): boolean {
  if (closed.has(key)) return true;
  try {
    return window.localStorage.getItem(key) === "closed";
  } catch {
    // The browser blocks saving. It only means that the notice comes back on the next visit.
    return false;
  }
}

function subscribe(notify: () => void) {
  window.addEventListener(EVENT, notify);
  return () => window.removeEventListener(EVENT, notify);
}

/** Whether this person closed something for good, and how to close it. Kept in this browser only. Closed on the server, so nothing flashes. */
export function useDismissed(key: string): [dismissed: boolean, dismiss: () => void] {
  const dismissed = useSyncExternalStore(subscribe, () => isDismissed(key), () => true);
  return [
    dismissed,
    () => {
      closed.add(key);
      try {
        window.localStorage.setItem(key, "closed");
      } catch {
        // See isDismissed.
      }
      window.dispatchEvent(new Event(EVENT));
    },
  ];
}
