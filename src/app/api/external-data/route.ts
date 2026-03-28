import { NextResponse } from "next/server";
import { env } from "@/config/env";
import { getAuthUser } from "@/lib/server/auth";
import { fetchExternalData } from "@/lib/server/external-api";

const EXTERNAL_API_URL =
  env.EXTERNAL_API_URL ??
  "https://jsonplaceholder.typicode.com/posts?_limit=10";

export async function GET() {
  const user = await getAuthUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = await fetchExternalData<unknown>(EXTERNAL_API_URL);
    return NextResponse.json({ data });
  } catch (error) {
    if (!env.isProduction) {
      const message =
        error instanceof Error ? error.message : "Failed to fetch data";
      return NextResponse.json({ error: message }, { status: 500 });
    }
    console.error("External data fetch failed:", error);
    return NextResponse.json(
      { error: "Failed to fetch external data" },
      { status: 500 }
    );
  }
}
