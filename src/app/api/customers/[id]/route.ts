import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/server/prisma";
import { withAuth, parseBody, isPrismaNotFoundError } from "@/lib/server/api-helpers";
import { customerSchema } from "@/lib/validation/customer";

export const GET = withAuth(
  async (
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ) => {
    const { id } = await params;

    try {
      const customer = await prisma.customer.findUnique({
        where: { id },
      });

      if (!customer) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }

      return NextResponse.json({ data: customer });
    } catch {
      return NextResponse.json(
        { error: "Failed to fetch customer" },
        { status: 500 }
      );
    }
  }
);

export const PUT = withAuth(
  async (
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ) => {
    const { id } = await params;

    try {
      const body = await request.json();
      const parsed = parseBody(customerSchema, body);

      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error }, { status: 400 });
      }

      const customer = await prisma.customer.update({
        where: { id },
        data: parsed.data,
      });

      return NextResponse.json({ data: customer });
    } catch (e) {
      if (isPrismaNotFoundError(e)) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
      return NextResponse.json(
        { error: "Failed to update customer" },
        { status: 500 }
      );
    }
  }
);

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return PUT(request, context);
}

export const DELETE = withAuth(
  async (
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ) => {
    const { id } = await params;

    try {
      await prisma.customer.delete({
        where: { id },
      });

      return NextResponse.json({ data: null });
    } catch (e) {
      if (isPrismaNotFoundError(e)) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
      return NextResponse.json(
        { error: "Failed to delete customer" },
        { status: 500 }
      );
    }
  }
);
