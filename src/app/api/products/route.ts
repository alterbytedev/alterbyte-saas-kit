import { NextRequest, NextResponse } from "next/server";
import { withAuthAndRateLimit, parseBody, parsePagination } from "@/lib/server/api-helpers";
import { productSchema } from "@/lib/validation/product";
import {
  listProducts,
  createProduct,
  isAllowedProductSort,
  isAllowedProductOrder,
} from "@/lib/server/services/product.service";

export const GET = withAuthAndRateLimit(async (request: NextRequest) => {
  const { searchParams } = new URL(request.url);
  const _sort = searchParams.get("_sort") ?? "createdAt";
  const _order = searchParams.get("_order") ?? "desc";
  const _search = searchParams.get("_search") ?? "";

  const sort = isAllowedProductSort(_sort) ? _sort : "createdAt";
  const order = isAllowedProductOrder(_order) ? _order : "desc";

  const { skip, take } = parsePagination(searchParams);

  try {
    const { items, total } = await listProducts({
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
      { error: "Failed to fetch products" },
      { status: 500 }
    );
  }
});

export const POST = withAuthAndRateLimit(async (request: NextRequest) => {
  try {
    const body = await request.json();
    const parsed = parseBody(productSchema, body);

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const item = await createProduct(parsed.data);
    return NextResponse.json({ data: item });
  } catch {
    return NextResponse.json(
      { error: "Failed to create product" },
      { status: 500 }
    );
  }
});
