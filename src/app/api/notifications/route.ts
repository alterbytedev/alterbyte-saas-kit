import { NextResponse } from "next/server";
import { withAuthUserAndRateLimit } from "@/lib/server/api-helpers";
import { listNotifications } from "@/lib/server/services/notification.service";

/** For the bell, which asks once a minute. */
export const GET = withAuthUserAndRateLimit(async (_request, user) =>
  NextResponse.json({ data: await listNotifications(user.id) })
);
