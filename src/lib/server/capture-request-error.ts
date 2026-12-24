import "server-only";

import type { Instrumentation } from "next";
import { auth } from "./better-auth";
import { recordError } from "./services/error.service";

async function findUser(cookie: string | undefined) {
  if (!cookie) return null;
  try {
    const session = await auth.api.getSession({ headers: new Headers({ cookie }) });
    return session && { id: session.user.id, superAdmin: session.user.superAdmin === true };
  } catch {
    return null;
  }
}

/** Called by Next.js for every error in a page, action or route that nobody caught. */
export const captureRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const header = (name: string) => [request.headers[name]].flat()[0];
  const digest = (error as { digest?: unknown } | null)?.digest;
  await recordError(error, {
    source: "server",
    kind: context.routeType,
    code: typeof digest === "string" ? digest : undefined,
    path: request.path,
    method: request.method,
    route: context.routePath,
    user: await findUser(header("cookie")),
    userAgent: header("user-agent"),
  });
};
