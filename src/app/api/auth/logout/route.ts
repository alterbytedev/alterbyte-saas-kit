import { auth, validateRequest } from "@/lib/server/auth";
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST(request: NextRequest) {
  const { session } = await validateRequest();

  if (session) {
    await auth.invalidateSession(session.id);
    const sessionCookie = auth.createBlankSessionCookie();
    (await cookies()).set(
      sessionCookie.name,
      sessionCookie.value,
      sessionCookie.attributes
    );
  }

  const url = new URL("/login", request.url);
  return NextResponse.redirect(url);
}
