import { NextResponse, type NextRequest } from "next/server";
import { receiveStripe } from "@/lib/server/services/payment.service";
import { reportError } from "@/lib/server/report-error";

/**
 * For Stripe only. No session and no rate limit: Stripe repeats a message it did not get answered,
 * and the signature is what lets it in. See docs/guide/payments.md
 */
export async function POST(request: NextRequest) {
  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "No signature" }, { status: 400 });
  try {
    await receiveStripe(await request.text(), signature);
    return NextResponse.json({ received: true });
  } catch (error) {
    // A wrong signature is not a fault of ours; anything else is logged, and Stripe sends it again.
    if (error instanceof Error && error.message === "Wrong signature") {
      return NextResponse.json({ error: "The signature is not right" }, { status: 400 });
    }
    await reportError(error, "stripe-webhook");
    return NextResponse.json({ error: "Could not record the message" }, { status: 500 });
  }
}
