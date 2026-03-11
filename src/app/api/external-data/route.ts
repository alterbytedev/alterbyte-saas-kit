import { NextResponse } from "next/server";
import { fetchExternalData } from "@/lib/server/external-api";

const EXTERNAL_API_URL =
  process.env.EXTERNAL_API_URL ??
  "https://jsonplaceholder.typicode.com/posts?_limit=10";

export async function GET() {
  try {
    const data = await fetchExternalData<unknown>(EXTERNAL_API_URL);
    return NextResponse.json(data);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch data";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
