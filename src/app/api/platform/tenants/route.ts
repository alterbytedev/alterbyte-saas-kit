import { NextResponse } from "next/server";
import { parseListQuery, withPermissionAndRateLimit } from "@/lib/server/api-helpers";
import { listTenantPage, TENANT_SORT_FIELDS } from "@/lib/server/services/tenant.service";

export const GET = withPermissionAndRateLimit(["platform:tenants"], async (request) => {
  const { items, total } = await listTenantPage(parseListQuery(request.nextUrl.searchParams, TENANT_SORT_FIELDS));
  return NextResponse.json({ data: items, total });
});
