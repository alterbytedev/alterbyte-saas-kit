import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/server/prisma";
import { withAuth, parseBody, parsePagination } from "@/lib/server/api-helpers";
import { productSchema } from "@/lib/validation/product";

const ALLOWED_SORT_FIELDS = ["createdAt", "name"] as const;
const ORDER_VALUES = ["asc", "desc"] as const;

function isAllowedSort(field: string): field is (typeof ALLOWED_SORT_FIELDS)[number] {
  return ALLOWED_SORT_FIELDS.includes(field as (typeof ALLOWED_SORT_FIELDS)[number]);
}

function isAllowedOrder(order: string): order is (typeof ORDER_VALUES)[number] {
  return ORDER_VALUES.includes(order as (typeof ORDER_VALUES)[number]);
}

export const GET = withAuth(async (request: NextRequest) => {
  const { searchParams } = new URL(request.url);
  const _sort = searchParams.get("_sort") ?? "createdAt";
  const _order = searchParams.get("_order") ?? "desc";

  const sort = isAllowedSort(_sort) ? _sort : "createdAt";
  const order = isAllowedOrder(_order) ? _order : "desc";

  const { skip, take } = parsePagination(searchParams);

  try {
    const [items, total] = await Promise.all([
      prisma.product.findMany({
        skip,
        take,
        orderBy: { [sort]: order },
      }),
      prisma.product.count(),
    ]);

    return NextResponse.json({ data: items, total });
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch products" },
      { status: 500 }
    );
  }
});

export const POST = withAuth(async (request: NextRequest) => {
  try {
    const body = await request.json();
    const parsed = parseBody(productSchema, body);

    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const item = await prisma.product.create({
      data: parsed.data,
    });

    return NextResponse.json({ data: item });
  } catch {
    return NextResponse.json(
      { error: "Failed to create product" },
      { status: 500 }
    );
  }
});
