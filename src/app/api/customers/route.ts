import { NextRequest, NextResponse } from "next/server";
import { withAuthAndRateLimit, parseBody, parsePagination } from "@/lib/server/api-helpers";
import { customerSchema } from "@/lib/validation/customer";
import {
  listCustomers,
  createCustomer,
  isAllowedCustomerSort,
  isAllowedCustomerOrder,
} from "@/lib/server/services/customer.service";

export const GET = withAuthAndRateLimit(async (request: NextRequest) => {
  const { searchParams } = new URL(request.url);
  const _sort = searchParams.get("_sort") ?? "createdAt";
  const _order = searchParams.get("_order") ?? "desc";
  const _search = searchParams.get("_search") ?? "";

  const sort = isAllowedCustomerSort(_sort) ? _sort : "createdAt";
  const order = isAllowedCustomerOrder(_order) ? _order : "desc";

  const { skip, take } = parsePagination(searchParams);

  try {
    const { items, total } = await listCustomers({
      skip,
      take,
      sort,
      order,
      search: _search || undefined,
      searchField: "name",
    });
    return NextResponse.json({ data: items, total });
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch customers" },
      { status: 500 }
    );
  }
});

export const POST = withAuthAndRateLimit(async (request: NextRequest) => {
  try {
    const body = await request.json();
    const parsed = parseBody(customerSchema, body);

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const customer = await createCustomer(parsed.data);
    return NextResponse.json({ data: customer });
  } catch {
    return NextResponse.json(
      { error: "Failed to create customer" },
      { status: 500 }
    );
  }
});
