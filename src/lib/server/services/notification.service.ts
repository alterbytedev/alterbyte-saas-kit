import "server-only";

import { prisma } from "@/lib/server/prisma";
import { reportError } from "@/lib/server/report-error";
import type { NotificationRow } from "@/lib/types";
import { daysFromNow } from "@/lib/utils";

const KEEP_DAYS = 90;
const MAX_SHOWN = 30;

export interface NewNotification {
  /** What happened, in a few words: "You are now Admin in Acme". */
  title: string;
  text?: string;
  /** Page in the dashboard it is about. */
  href?: string;
  /** Set it when only members may know. Someone who leaves no longer sees it. */
  workspaceId?: string;
}

/** The same after a change on the settings page and after a link from an email. */
export const PASSWORD_CHANGED: NewNotification = {
  title: "Your password was changed",
  text: "Your other devices are signed out. Was it not you? Reset your password now, and tell an administrator.",
  href: "/dashboard/settings",
};

/**
 * Tells people something they have to know or do. Call it after the change
 * worked, and leave out who did it. A failure is reported and never stops the
 * change itself.
 */
export async function notify(userIds: string[], notification: NewNotification): Promise<void> {
  const people = [...new Set(userIds)];
  if (people.length === 0) return;
  try {
    await prisma.notification.createMany({ data: people.map((userId) => ({ ...notification, userId })) });
    await prisma.notification.deleteMany({ where: { userId: { in: people }, createdAt: { lt: daysFromNow(-KEEP_DAYS) } } });
  } catch (error) {
    await reportError(error, "notification");
  }
}

/** The owners and admins of a company, except the person it is about. */
export async function notifyManagers(workspaceId: string, exceptUserId: string, notification: Omit<NewNotification, "workspaceId">): Promise<void> {
  try {
    const managers = await prisma.workspaceMember.findMany({
      where: { workspaceId, role: { in: ["owner", "admin"] }, userId: { not: exceptUserId } },
      select: { userId: true },
    });
    await notify(managers.map(({ userId }) => userId), { ...notification, workspaceId });
  } catch (error) {
    await reportError(error, "notification");
  }
}

/** By address, for an invitation. Does not say whether there is an account: that is nobody's business. */
export async function notifyAddress(email: string, notification: NewNotification): Promise<void> {
  try {
    const user = await prisma.user.findUnique({ where: { email, emailVerified: true }, select: { id: true } });
    if (user) await notify([user.id], notification);
  } catch (error) {
    await reportError(error, "notification");
  }
}

/** Takes a question back that was answered or withdrawn. By its address, so give each question one of its own. */
export async function removeNotifications(href: string): Promise<void> {
  try {
    await prisma.notification.deleteMany({ where: { href } });
  } catch (error) {
    await reportError(error, "notification");
  }
}

/** Newest first. The person comes from the session, never from the request. */
export async function listNotifications(userId: string): Promise<NotificationRow[]> {
  const rows = await prisma.notification.findMany({
    where: { userId, OR: [{ workspaceId: null }, { workspace: { members: { some: { userId } } } }] },
    orderBy: { createdAt: "desc" },
    take: MAX_SHOWN,
    select: { id: true, title: true, text: true, href: true, readAt: true, createdAt: true },
  });
  return rows.map(({ readAt, ...row }) => ({ ...row, isRead: readAt !== null }));
}

export async function markRead(userId: string, ids: string[]): Promise<void> {
  await prisma.notification.updateMany({ where: { userId, id: { in: ids }, readAt: null }, data: { readAt: new Date() } });
}
