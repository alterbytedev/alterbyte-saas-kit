"use server";

import { withActionPermission, type ActionResult } from "@/lib/server/action-helpers";

/** Anyone can call an action without the page, so it checks its own permission. */
export async function runSample(): Promise<ActionResult> {
  return withActionPermission(["samples:run"], async () => ({ success: true }));
}
