import { NextResponse, type NextRequest } from "next/server";
import { receiveXendit } from "@/lib/server/services/payment.service";
import { reportError } from "@/lib/server/report-error";

/** For Xendit only. No session and no rate limit: the callback token is what lets it in. See docs/guide/payments.md */
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "The message is not JSON" }, { status: 400 });
  }
  try {
    await receiveXendit(request.headers.get("x-callback-token"), body);
    return NextResponse.json({ received: true });
  } catch (error) {
    if (error instanceof Error && error.message === "Wrong callback token") {
      return NextResponse.json({ error: "Nobody is known who signs like this" }, { status: 401 });
    }
    await reportError(error, "xendit-webhook");
    return NextResponse.json({ error: "Could not record the message" }, { status: 500 });
  }
}
