import { NextResponse, type NextRequest } from "next/server";
import { parseBody, withRateLimit } from "@/lib/server/api-helpers";
import { vitalSchema } from "@/lib/vitals";

/**
 * Public: a visitor's browser reports how fast a page was. Each report is one line in the server log,
 * with its path, so the slow pages can be found. The rate limit keeps one address from flooding it.
 */
export const POST = withRateLimit(async (request: NextRequest) => {
  const parsed = parseBody(vitalSchema, await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error }, { status: 400 });
  console.info(JSON.stringify({ kind: "web-vital", ...parsed.data }));
  return new NextResponse(null, { status: 204 });
});
