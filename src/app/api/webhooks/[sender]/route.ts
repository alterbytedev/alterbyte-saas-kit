import { NextResponse, type NextRequest } from "next/server";
import { withRateLimit } from "@/lib/server/api-helpers";
import { receiveMessage } from "@/lib/server/services/webhook.service";

const MAX_LENGTH = 1_000_000;

/** For other systems. They have no session: the signature of each message is what lets it in. */
export const POST = withRateLimit(async (request: NextRequest, { params }: { params: Promise<{ sender: string }> }) => {
  const { sender } = await params;
  // As it came in: reading and writing the JSON again can change it, and the signature with it.
  const body = await request.text();
  if (body.length > MAX_LENGTH) return NextResponse.json({ error: "This message is too large" }, { status: 413 });
  const result = await receiveMessage(sender, request.headers, body);
  if (result === "unknown") return NextResponse.json({ error: "Nobody is known who signs like this" }, { status: 401 });
  if (result === "invalid") return NextResponse.json({ error: "The data of this message is not complete" }, { status: 400 });
  return NextResponse.json({ data: { result } });
});
