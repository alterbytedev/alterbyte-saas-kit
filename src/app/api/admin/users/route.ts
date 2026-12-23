import { NextResponse } from "next/server";
import { parseListQuery, withPermissionAndRateLimit } from "@/lib/server/api-helpers";
import { listUserPage, USER_SORT_FIELDS } from "@/lib/server/services/user.service";

export const GET = withPermissionAndRateLimit(["admin:users"], async (request) => {
  const params = request.nextUrl.searchParams;
  const status = params.get("status");
  const { items, total } = await listUserPage({
    ...parseListQuery(params, USER_SORT_FIELDS),
    role: params.get("role") || undefined,
    verified: status === "verified" ? true : status === "pending" ? false : undefined,
  });
  return NextResponse.json({ data: items, total });
});
