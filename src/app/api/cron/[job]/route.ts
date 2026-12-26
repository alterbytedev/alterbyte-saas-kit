import { NextResponse, type NextRequest } from "next/server";
import { cronJobs } from "@/config/cron";
import { env } from "@/config/env";
import { isSameSecret } from "@/lib/server/signature";

/**
 * For the scheduler of a host that keeps no server running, such as Vercel (see vercel.json). `CRON_SECRET` is what
 * lets it in; without that setting nobody gets in. An error is logged by itself, and the scheduler sees a 500.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ job: string }> }) {
  const given = request.headers.get("authorization") ?? "";
  if (!env.CRON_SECRET || !isSameSecret(given, `Bearer ${env.CRON_SECRET}`)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { job: name } = await params;
  const job = cronJobs.find((one) => one.name === name);
  if (!job) return NextResponse.json({ error: "This job does not exist" }, { status: 404 });
  await job.run();
  return NextResponse.json({ done: name });
}
