import { NextResponse } from "next/server";
import { buildOpenApi } from "@/config/api-docs";
import { env } from "@/config/env";

/** The documented routes, for other systems. Public: it names routes, never data. */
export function GET() {
  return NextResponse.json(buildOpenApi(env.APP_URL), {
    headers: { "Cache-Control": "public, max-age=3600" },
  });
}
