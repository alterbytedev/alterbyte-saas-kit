import { NextResponse } from "next/server";
import { parseListQuery, withPermissionAndRateLimit } from "@/lib/server/api-helpers";
import { ERROR_SORT_FIELDS, listErrorPage } from "@/lib/server/services/error.service";

export const GET = withPermissionAndRateLimit(["platform:errors"], async (request) => {
  const params = request.nextUrl.searchParams;
  const status = params.get("status");
  const source = params.get("source");
  const { items, total } = await listErrorPage({
    ...parseListQuery(params, ERROR_SORT_FIELDS),
    resolved: status === "fixed" ? true : status === "open" ? false : undefined,
    source: source === "server" || source === "browser" ? source : undefined,
  });
  return NextResponse.json({ data: items, total });
});
