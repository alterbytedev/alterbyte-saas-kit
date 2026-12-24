import { NextResponse } from "next/server";
import { isAllowed } from "@/lib/rbac";
import { parseBody, withAuthUserAndRateLimit } from "@/lib/server/api-helpers";
import { getPermissions } from "@/lib/server/permissions";
import { RuleError } from "@/lib/server/rules";
import { getTaskKind, listTasks, startTask } from "@/lib/server/services/background-task.service";
import { runInBackground } from "@/lib/server/task-runner";
import { getActiveTenant } from "@/lib/server/tenant";
import { startTaskSchema } from "@/lib/validation/background-task";

/** Seconds. The work goes on after the answer, but not longer than this. See task-runner.ts */
export const maxDuration = 300;

/** Only the own tasks, so being signed in is enough. */
export const GET = withAuthUserAndRateLimit(async (_request, user) => {
  const tenant = await getActiveTenant(user);
  return NextResponse.json({ data: await listTasks({ tenantId: tenant.id, userId: user.id }) });
});

/** Answers at once with the id, long before the work is done. */
export const POST = withAuthUserAndRateLimit(async (request, user) => {
  const parsed = parseBody(startTaskSchema, await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error }, { status: 400 });
  try {
    const { permission } = getTaskKind(parsed.data.kind);
    if (!isAllowed(await getPermissions(user), [permission])) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const tenant = await getActiveTenant(user);
    const run = await startTask({ tenantId: tenant.id, userId: user.id }, parsed.data.kind, parsed.data.input);
    runInBackground(run);
    return NextResponse.json({ data: { id: run.id } }, { status: 202 });
  } catch (error) {
    if (error instanceof RuleError) return NextResponse.json({ error: error.message }, { status: 400 });
    throw error;
  }
});
