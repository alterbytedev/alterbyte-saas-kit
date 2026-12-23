"use server";

import { z } from "zod";
import type { ActionResult } from "@/lib/forms";
import { withActionPermission } from "@/lib/server/action-helpers";
import { customerSchema } from "./schema";

/** Checks the rows again, because anyone can call an action. A real one saves them with `createMany`. */
export async function importCustomers(rows: unknown): Promise<ActionResult> {
  return withActionPermission(["samples:view"], async () => {
    const parsed = z.array(customerSchema).min(1).max(1000).safeParse(rows);
    if (!parsed.success) return { error: "These rows cannot be imported. Choose the file again." };
    return { success: true };
  });
}
