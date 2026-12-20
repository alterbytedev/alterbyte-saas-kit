import "server-only";

import { headers } from "next/headers";
import { getAuthUser } from "./auth";
import { recordError } from "./services/error.service";

/**
 * Saves an error that your code catches and does not throw again. Errors that
 * nobody catches are saved by themselves, see `src/instrumentation.ts`.
 */
export async function reportError(error: unknown, kind: string): Promise<void> {
  console.error(`[${kind}]`, error);
  const request = await headers().catch(() => undefined);
  const referer = request?.get("referer");
  await recordError(error, {
    source: "server",
    kind,
    path: referer && URL.canParse(referer) ? new URL(referer).pathname : undefined,
    user: request && (await getAuthUser().catch(() => null)),
    userAgent: request?.get("user-agent"),
  });
}
