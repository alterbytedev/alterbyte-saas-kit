"use server";

import { revalidatePath } from "next/cache";
import { withActionPermission, type ActionResult } from "./action-helpers";
import { setErrorResolved } from "./services/error.service";

export async function resolveError(id: string, resolved: boolean): Promise<ActionResult> {
  return withActionPermission(["platform:errors"], async () => {
    if (!(await setErrorResolved(id, resolved))) return { error: "This error no longer exists." };
    revalidatePath("/dashboard/platform/errors", "layout");
    return { success: true };
  });
}
