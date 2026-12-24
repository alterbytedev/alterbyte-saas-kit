import { NextResponse, type NextRequest } from "next/server";
import { parseBody, withRateLimit } from "@/lib/server/api-helpers";
import { receiveCallback } from "@/lib/server/services/background-task.service";
import { taskCallbackSchema } from "@/lib/validation/background-task";

/** For another system that works for us. It has no session: the token of this one task is what lets it in. */
export const POST = withRateLimit(async (request: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const token = /^Bearer (\S+)$/.exec(request.headers.get("authorization") ?? "")?.[1];
  const parsed = parseBody(taskCallbackSchema, await request.json().catch(() => null));
  if (!token) return NextResponse.json({ error: "Send the token of the task" }, { status: 401 });
  if (!parsed.success) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const { id } = await params;
  if (!(await receiveCallback(id, token, parsed.data))) {
    return NextResponse.json({ error: "This task is over, or the token is not for it" }, { status: 409 });
  }
  return NextResponse.json({ data: { id } });
});
