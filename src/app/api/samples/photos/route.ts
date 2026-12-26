import { NextResponse } from "next/server";
import { withPermissionAndRateLimit } from "@/lib/server/api-helpers";
import { photoPage } from "@/app/dashboard/samples/infinite/photos";

/** One page of photos. `?cursor=` is the `next` of the page before. */
export const GET = withPermissionAndRateLimit(["samples:view"], async (request) => {
  const cursor = request.nextUrl.searchParams.get("cursor");
  return NextResponse.json({ data: photoPage(cursor) });
});
