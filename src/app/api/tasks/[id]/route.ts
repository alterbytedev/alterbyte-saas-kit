import { NextResponse } from "next/server";
import { parseBody, validateCuid, withAuthUserAndRateLimit } from "@/lib/server/api-helpers";
import { RuleError } from "@/lib/server/rules";
import { cancelTask, pauseTask, resumeTask } from "@/lib/server/services/background-task.service";
import { runInBackground } from "@/lib/server/task-runner";
import { getActiveTenant } from "@/lib/server/tenant";
import { taskActionSchema } from "@/lib/validation/background-task";

type Context = { params: Promise<{ id: string }> };

/** Resume goes on with the work, so it needs the same time as a start. */
export const maxDuration = 300;

/** Pause, resume or cancel. "Try again" is resume too: it goes on after the last step that worked. */
export const POST = withAuthUserAndRateLimit(async (request, user, { params }: Context) => {
  const { id } = await params;
  const checked = validateCuid(id);
  if (!checked.valid) return NextResponse.json({ error: checked.error }, { status: 400 });
  const parsed = parseBody(taskActionSchema, await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const owner = { tenantId: (await getActiveTenant(user)).id, userId: user.id };
  try {
    if (parsed.data.action === "resume") {
      const run = await resumeTask(owner, id);
      if (run) runInBackground(run);
    } else if (parsed.data.action === "pause") await pauseTask(owner, id);
    else await cancelTask(owner, id);
    // Also when nothing changed, such as a task that was done a moment earlier: the list shows what is true.
    return NextResponse.json({ data: { id } });
  } catch (error) {
    if (error instanceof RuleError) return NextResponse.json({ error: error.message }, { status: 400 });
    throw error;
  }
});
