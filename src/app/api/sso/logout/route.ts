import { NextResponse, type NextRequest } from "next/server";
import { sso } from "@/config/sso";
import { withRateLimit } from "@/lib/server/api-helpers";
import { reportError } from "@/lib/server/report-error";
import { endSsoSessions } from "@/lib/server/services/sso.service";
import { readLogoutToken } from "@/lib/server/sso-tokens";

/**
 * The other website calls this when someone signs out there, from its server.
 * The form field `logout_token` is the one of OpenID Connect Back-Channel Logout,
 * so Keycloak and others can do it without code.
 */
export const POST = withRateLimit(async (request: NextRequest) => {
  const answer = (body: object, status: number) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
  if (!sso) return answer({ error: "There is no other website" }, 404);
  const token = await request.formData().then((form) => form.get("logout_token"), () => null);
  if (typeof token !== "string") return answer({ error: "Send logout_token as a form field" }, 400);
  try {
    await endSsoSessions(await readLogoutToken(token));
  } catch (error) {
    await reportError(error, "sso");
    return answer({ error: "This logout_token is not valid" }, 400);
  }
  // The same answer whether there was a session or not.
  return answer({ data: "ok" }, 200);
});
