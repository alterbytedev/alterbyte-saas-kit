import { NextRequest, NextResponse } from "next/server";
import {
  withAuthAndRateLimit,
  parseBody,
  isPrismaNotFoundError,
  validateCuid,
} from "@/lib/server/api-helpers";
import { productSchema } from "@/lib/validation/product";
import {
  getProductById,
  updateProduct,
  deleteProduct,
} from "@/lib/server/services/product.service";

export const GET = withAuthAndRateLimit(
  async (
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ) => {
    const { id } = await params;
    const idCheck = validateCuid(id);
    if (!idCheck.valid) {
      return NextResponse.json({ error: idCheck.error }, { status: 400 });
    }

    try {
      const item = await getProductById(id);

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

export const PUT = withAuthAndRateLimit(
  async (
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ) => {
    const { id } = await params;
    const idCheck = validateCuid(id);
    if (!idCheck.valid) {
      return NextResponse.json({ error: idCheck.error }, { status: 400 });
    }

    try {
      const body = await request.json();
      const parsed = parseBody(productSchema, body);

      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error }, { status: 400 });
      }

      const item = await updateProduct(id, parsed.data);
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

export const DELETE = withAuthAndRateLimit(
  async (
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ) => {
    const { id } = await params;
    const idCheck = validateCuid(id);
    if (!idCheck.valid) {
      return NextResponse.json({ error: idCheck.error }, { status: 400 });
    }

    try {
      await deleteProduct(id);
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
