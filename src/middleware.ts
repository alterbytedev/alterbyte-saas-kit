import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { PATH_HEADER } from "@/config/auth-paths";
import { env } from "@/config/env";

/** Only our own address may read answers from another tab or site. Others get no header, so the browser refuses. */
function addCors(request: NextRequest, response: NextResponse): NextResponse {
  response.headers.append("Vary", "Origin");
  if (request.headers.get("origin") === env.APP_URL) {
    response.headers.set("Access-Control-Allow-Origin", env.APP_URL);
    response.headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    response.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    response.headers.set("Access-Control-Allow-Credentials", "true");
  }
  return response;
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
    // The cookie can belong to a session that ended. Then the page itself sends people to sign in.
    const headers = new Headers(request.headers);
    headers.set(PATH_HEADER, `${pathname}${request.nextUrl.search}`);
    return NextResponse.next({ request: { headers } });
  }

  if (!isApiRoute) return NextResponse.next();
  return addCors(
    request,
    request.method === "OPTIONS" ? new NextResponse(null, { status: 204 }) : NextResponse.next()
  );
}

export const config = {
  matcher: ["/dashboard/:path*", "/api/:path*"],
};
