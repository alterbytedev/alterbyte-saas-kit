"use client";

import { useSyncExternalStore } from "react";
import { toDay, type Day } from "@/lib/dates";

const never = () => () => {};

/** Today where the person is. Nothing on the server, which may be in another time zone. */
export function useToday(): Day | undefined {
  return useSyncExternalStore(never, () => toDay(new Date()), () => undefined);
}
