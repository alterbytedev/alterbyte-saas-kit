import { NextRequest, NextResponse } from "next/server";
import { verifyEmailToken } from "@/lib/server/services/email-verification.service";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");

  if (!token) {
    return NextResponse.redirect(new URL("/dashboard?error=invalid-token", request.url));
  }

  const result = await verifyEmailToken(token);

  if (result.error) {
    return NextResponse.redirect(
      new URL(`/dashboard?error=${encodeURIComponent(result.error)}`, request.url)
    );
  }

  // Redirect to dashboard with a success message
  return NextResponse.redirect(new URL("/dashboard?verified=true", request.url));
}
