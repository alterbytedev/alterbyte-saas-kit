import { NextResponse, type NextRequest } from "next/server";
import { parseBody } from "@/lib/server/api-helpers";
import { getAuthUser } from "@/lib/server/auth";
import { checkRateLimit, getClientIdentifier } from "@/lib/server/rate-limit";
import { recordError } from "@/lib/server/services/error.service";
import { browserErrorSchema } from "@/lib/validation/browser-error";

const MAX_BODY = 32_000;

/** Errors from the browser. Open to everyone: people who are signed out have errors too. */
export async function POST(request: NextRequest) {
  const { allowed } = await checkRateLimit("browser-error", getClientIdentifier(request.headers));
  if (!allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  const text = await request.text();
  if (text.length > MAX_BODY) return NextResponse.json({ error: "Too large" }, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = parseBody(browserErrorSchema, body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const { name, message, stack, code, path, breadcrumbs } = parsed.data;
  await recordError(
    { name, message, stack },
    {
      source: "browser",
      kind: "browser",
      code,
      path,
      breadcrumbs,
      user: await getAuthUser(),
      userAgent: request.headers.get("user-agent"),
    }
  );
  return new NextResponse(null, { status: 204 });
}
