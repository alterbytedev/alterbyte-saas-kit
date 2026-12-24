import { NextResponse } from "next/server";
import { z } from "zod";
import { parseBody, withPermissionAndRateLimit } from "@/lib/server/api-helpers";
import { fetchPicture } from "@/lib/server/fetch-picture";

const MAX_SIZE = 4_000_000;
const schema = z.object({ address: z.string("Give the address of a picture").max(2000, "This address is too long") });

/**
 * Gets a picture of another website and hands it back, because the sample keeps
 * nothing. A real one saves `bytes` with `putObject` and answers the new address.
 */
export const POST = withPermissionAndRateLimit(["samples:view"], async (request) => {
  const parsed = parseBody(schema, await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const picture = await fetchPicture(parsed.data.address, { maxSize: MAX_SIZE });
  if (!picture.ok) return NextResponse.json({ error: picture.error }, { status: picture.status });
  return new NextResponse(Buffer.from(picture.bytes), { headers: { "Content-Type": picture.type, "Cache-Control": "no-store" } });
});
