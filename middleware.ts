import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { env } from "@/config/env";

function getApiCorsHeaders(request: NextRequest): Record<string, string> {
  const origin = request.headers.get("origin");
  const allowedOrigins = [env.APP_URL];
  const allowOrigin = origin && allowedOrigins.includes(origin) ? origin : "null";

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Credentials": "true",
  };
}

/**
 * Edge middleware for lightweight request gating and CORS on the API.
 * Full auth/session validation stays in server-side code. Security headers are
 * in next.config.ts, so that they cover every page.
 */
export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isApiRoute = pathname.startsWith("/api/");
  const isProtectedRoute = pathname.startsWith("/dashboard");

  if (isProtectedRoute) {
    // Over https the cookie name starts with "__Secure-". This helper knows both.
    if (!getSessionCookie(request)) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("callbackUrl", `${pathname}${request.nextUrl.search}`);
      return NextResponse.redirect(loginUrl);
    }
  }

  if (request.method === "OPTIONS" && isApiRoute) {
    const response = new NextResponse(null, { status: 204 });
    for (const [key, value] of Object.entries(getApiCorsHeaders(request))) {
      response.headers.set(key, value);
    }
    return response;
  }

  const response = NextResponse.next();
  if (isApiRoute) {
    for (const [key, value] of Object.entries(getApiCorsHeaders(request))) {
      response.headers.set(key, value);
    }
  }
  return response;
}

export const config = {
  matcher: ["/dashboard/:path*", "/api/:path*"],
};
