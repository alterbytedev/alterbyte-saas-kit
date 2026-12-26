"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { APIError } from "better-auth";
import { auth } from "./better-auth";
import { requireAuth } from "./auth";
import { reportError } from "./report-error";
import { withActionPermission } from "./action-helpers";
import type { ActionResult } from "@/lib/forms";

/** Looks at the site as this person. Only someone who may use the platform pages gets through; the plugin checks super admin too. */
export async function startImpersonating(userId: string): Promise<ActionResult> {
  return withActionPermission(["platform:users"], async () => {
    try {
      await auth.api.startImpersonating({ body: { userId }, headers: await headers() });
    } catch (error) {
      if (error instanceof APIError && error.statusCode < 500) return { error: error.message };
      await reportError(error, "impersonation");
      return { error: "Could not start. Try again in a moment." };
    }
    redirect("/dashboard");
  });
}

/** Back to the super admin's own session. Anyone signed in can press it: the one who looks as someone else. */
export async function stopImpersonating(): Promise<void> {
  await requireAuth();
  await auth.api.stopImpersonating({ headers: await headers() });
  redirect("/dashboard/platform");
}
