import { NextRequest, NextResponse } from "next/server";
import {
  withAuthAndRateLimit,
  parseBody,
  isPrismaNotFoundError,
  validateCuid,
} from "@/lib/server/api-helpers";
import { customerSchema } from "@/lib/validation/customer";
import {
  getCustomerById,
  updateCustomer,
  deleteCustomer,
} from "@/lib/server/services/customer.service";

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
      const customer = await getCustomerById(id);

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
      const parsed = parseBody(customerSchema, body);

      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error }, { status: 400 });
      }

      const customer = await updateCustomer(id, parsed.data);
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
      await deleteCustomer(id);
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
