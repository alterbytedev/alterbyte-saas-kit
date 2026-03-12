import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { fetchExternalData } from "@/lib/server/external-api";

const EXTERNAL_API_URL =
  process.env.EXTERNAL_API_URL ??
  "https://jsonplaceholder.typicode.com/posts?_limit=10";

export async function GET() {
  try {
    await requireAuth();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = await fetchExternalData<unknown>(EXTERNAL_API_URL);
    return NextResponse.json({ data });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch data";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
