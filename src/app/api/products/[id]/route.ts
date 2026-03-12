import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/server/prisma";
import { withAuth, parseBody, isPrismaNotFoundError } from "@/lib/server/api-helpers";
import { productSchema } from "@/lib/validation/product";

export const GET = withAuth(
  async (
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ) => {
    const { id } = await params;

    try {
      const item = await prisma.product.findUnique({
        where: { id },
      });

      if (!item) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }

      return NextResponse.json({ data: item });
    } catch {
      return NextResponse.json(
        { error: "Failed to fetch product" },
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
      const parsed = parseBody(productSchema, body);

      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error }, { status: 400 });
      }

      const item = await prisma.product.update({
        where: { id },
        data: parsed.data,
      });

      return NextResponse.json({ data: item });
    } catch (e) {
      if (isPrismaNotFoundError(e)) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
      return NextResponse.json(
        { error: "Failed to update product" },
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
      await prisma.product.delete({
        where: { id },
      });

      return NextResponse.json({ data: null });
    } catch (e) {
      if (isPrismaNotFoundError(e)) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
      return NextResponse.json(
        { error: "Failed to delete product" },
        { status: 500 }
      );
    }
  }
);
