import { NextResponse } from "next/server";
import { withPermissionAndRateLimit } from "@/lib/server/api-helpers";
import { readUpload } from "@/lib/server/file-check";

// Vercel refuses a body above 4.5 MB before it gets here.
const MAX_SIZE = 4_000_000;

/** Checks a file and forgets it. A real one saves it with `putObject` and keeps the key in the database. */
export const POST = withPermissionAndRateLimit(["samples:view"], async (request) => {
  const file = await readUpload(request, {
    maxSize: MAX_SIZE,
    types: ["application/pdf", "image/png", "image/jpeg", "image/webp", "text/csv"],
  });
  if (!file.ok) return NextResponse.json({ error: file.error }, { status: file.status });
  return NextResponse.json({ data: { name: file.name, type: file.type, size: file.bytes.length } }, { status: 201 });
});
