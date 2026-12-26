import { NextResponse, type NextRequest } from "next/server";
import { parseBody } from "@/lib/server/api-helpers";
import { checkRateLimit, getClientIdentifier } from "@/lib/server/rate-limit";
import { vitalsSchema } from "@/lib/vitals";

/**
 * Public: a visitor's browser reports how fast a page was. Each measurement is one line in the server log,
 * with its path, so the slow pages can be found. The rate limit keeps one address from flooding it.
 */
export async function POST(request: NextRequest) {
  const { allowed } = await checkRateLimit("web-vital", getClientIdentifier(request.headers));
  if (!allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const parsed = parseBody(vitalsSchema, await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error }, { status: 400 });
  for (const vital of parsed.data) console.info(JSON.stringify({ kind: "web-vital", ...vital }));
  return new NextResponse(null, { status: 204 });
}
