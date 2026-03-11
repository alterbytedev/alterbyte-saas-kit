import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/server/prisma";
import { requireAuth } from "@/lib/server/auth";
import { customerSchema } from "@/lib/validation/customer";

export async function GET(request: NextRequest) {
  try {
    await requireAuth();

    const { searchParams } = new URL(request.url);
    const _start = searchParams.get("_start");
    const _end = searchParams.get("_end");
    const _sort = searchParams.get("_sort") ?? "createdAt";
    const _order = searchParams.get("_order") ?? "desc";

    const skip = _start ? parseInt(_start, 10) : 0;
    const take = _end ? parseInt(_end, 10) - skip : 10;

    const [customers, total] = await Promise.all([
      prisma.customer.findMany({
        skip,
        take,
        orderBy: { [_sort]: _order as "asc" | "desc" },
      }),
      prisma.customer.count(),
    ]);

    const response = NextResponse.json(customers);
    response.headers.set("x-total-count", String(total));
    return response;
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAuth();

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
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
