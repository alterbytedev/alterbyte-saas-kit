import { NextResponse } from "next/server";
import { parseListQuery, withPermissionAndRateLimit } from "@/lib/server/api-helpers";
import { listUserPage, USER_SORT_FIELDS } from "@/lib/server/services/user.service";

export const GET = withPermissionAndRateLimit(["platform:users"], async (request) => {
  const params = request.nextUrl.searchParams;
  const status = params.get("status");
  const role = params.get("role") || undefined;
  const { items, total } = await listUserPage({
    ...parseListQuery(params, USER_SORT_FIELDS),
    // "super-admin" is in the same filter, but it is not a role in a tenant.
    role: role === "super-admin" ? undefined : role,
    superAdmin: role === "super-admin" ? true : undefined,
    verified: status === "verified" ? true : status === "pending" ? false : undefined,
  });
  return NextResponse.json({ data: items, total });
});
