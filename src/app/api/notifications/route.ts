import { NextResponse } from "next/server";
import { withAuthUserAndRateLimit } from "@/lib/server/api-helpers";
import { failSilentTasks } from "@/lib/server/services/background-task.service";
import { listNotifications } from "@/lib/server/services/notification.service";

/** For the bell, which asks once a minute. */
export const GET = withAuthUserAndRateLimit(async (_request, user) => {
  // First, so the news about it is in this answer.
  await failSilentTasks(user.id);
  return NextResponse.json({ data: await listNotifications(user.id) });
});
