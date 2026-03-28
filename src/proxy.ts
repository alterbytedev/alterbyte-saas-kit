import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { env } from "@/config/env";

/**
 * Security headers for defense-in-depth.
 * Applied to all routes.
 */
const securityHeaders: Record<string, string> = {
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self';",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

/** CORS: allow same-origin only. Uses request origin when it matches our host. */
function getApiCorsHeaders(request: NextRequest): Record<string, string> {
  const origin = request.headers.get("origin");
  const ourOrigin = request.nextUrl.origin;
  const allowOrigin =
    origin && (origin === ourOrigin || new URL(origin).host === new URL(ourOrigin).host)
      ? origin
      : ourOrigin;

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Credentials": "true",
  };
}

export function proxy(request: NextRequest) {
  const isApiRoute = request.nextUrl.pathname.startsWith("/api/");

  if (request.method === "OPTIONS" && isApiRoute) {
    const response = new NextResponse(null, { status: 204 });
    for (const [key, value] of Object.entries(getApiCorsHeaders(request))) {
      response.headers.set(key, value);
    }
    return response;
  }

  const response = NextResponse.next();

  for (const [key, value] of Object.entries(securityHeaders)) {
    response.headers.set(key, value);
  }

  if (isApiRoute) {
    for (const [key, value] of Object.entries(getApiCorsHeaders(request))) {
      response.headers.set(key, value);
    }
  }

  if (env.isProduction && request.nextUrl.protocol === "https:") {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains; preload"
    );
  }

  return response;
}
