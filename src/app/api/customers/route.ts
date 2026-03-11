import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/server/prisma";
import { requireAuth } from "@/lib/server/auth";
import { customerSchema } from "@/lib/validation/customer";

const ALLOWED_SORT_FIELDS = ["createdAt", "name", "email", "city", "companyName"] as const;
const ORDER_VALUES = ["asc", "desc"] as const;

function isAllowedSort(field: string): field is (typeof ALLOWED_SORT_FIELDS)[number] {
  return ALLOWED_SORT_FIELDS.includes(field as (typeof ALLOWED_SORT_FIELDS)[number]);
}

function isAllowedOrder(order: string): order is (typeof ORDER_VALUES)[number] {
  return ORDER_VALUES.includes(order as (typeof ORDER_VALUES)[number]);
}

export async function GET(request: NextRequest) {
  try {
    await requireAuth();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const _start = searchParams.get("_start");
  const _end = searchParams.get("_end");
  const _sort = searchParams.get("_sort") ?? "createdAt";
  const _order = searchParams.get("_order") ?? "desc";

  const sort = isAllowedSort(_sort) ? _sort : "createdAt";
  const order = isAllowedOrder(_order) ? _order : "desc";

  const skip = _start ? parseInt(_start, 10) : 0;
  const take = _end ? Math.max(0, parseInt(_end, 10) - skip) : 10;

  try {
    const [customers, total] = await Promise.all([
      prisma.customer.findMany({
        skip,
        take,
        orderBy: { [sort]: order },
      }),
      prisma.customer.count(),
    ]);

    const response = NextResponse.json(customers);
    response.headers.set("x-total-count", String(total));
    return response;
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch customers" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAuth();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = customerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? "Validation failed" },
        { status: 400 }
      );
    }

    const customer = await prisma.customer.create({
      data: parsed.data,
    });

    return NextResponse.json(customer);
  } catch {
    return NextResponse.json(
      { error: "Failed to create customer" },
      { status: 500 }
    );
  }
}
