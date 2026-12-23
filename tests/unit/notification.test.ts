import { beforeEach, describe, expect, it, vi } from "vitest";
import { formatAgo } from "@/lib/utils";

const { db, reportError } = vi.hoisted(() => ({
  db: {
    notification: { createMany: vi.fn(), deleteMany: vi.fn(), findMany: vi.fn(), updateMany: vi.fn() },
    workspaceMember: { findMany: vi.fn() },
    user: { findUnique: vi.fn() },
  },
  reportError: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/prisma", () => ({ prisma: db }));
vi.mock("@/lib/server/report-error", () => ({ reportError }));
vi.mock("@/lib/server/auth", () => ({ requireVerifiedAuth: async () => ({ id: "me" }) }));

import { markNotificationsRead } from "@/lib/server/notification-actions";
import { listNotifications, notify, notifyAddress, notifyManagers } from "@/lib/server/services/notification.service";

beforeEach(() => vi.resetAllMocks());

describe("notify", () => {
  it("writes one row for each person, and removes their old ones", async () => {
    await notify(["a", "b", "a"], { title: "Hello", href: "/dashboard" });
    expect(db.notification.createMany).toHaveBeenCalledWith({
      data: [{ title: "Hello", href: "/dashboard", userId: "a" }, { title: "Hello", href: "/dashboard", userId: "b" }],
    });
    const { userId, createdAt } = db.notification.deleteMany.mock.calls[0][0].where;
    expect(userId).toEqual({ in: ["a", "b"] });
    expect(Math.round((Date.now() - createdAt.lt.getTime()) / 86_400_000)).toBe(90);
  });

  it("never stops the change that it is about", async () => {
    const lost = new Error("no database");
    db.notification.createMany.mockRejectedValue(lost);
    db.workspaceMember.findMany.mockRejectedValue(lost);
    db.user.findUnique.mockRejectedValue(lost);
    await expect(notify(["a"], { title: "x" })).resolves.toBeUndefined();
    await expect(notifyManagers("w", "a", { title: "x" })).resolves.toBeUndefined();
    await expect(notifyAddress("a@example.com", { title: "x" })).resolves.toBeUndefined();
    expect(reportError.mock.calls).toEqual([[lost, "notification"], [lost, "notification"], [lost, "notification"]]);
  });

  it("asks nothing of the database when there is nobody to tell", async () => {
    db.workspaceMember.findMany.mockResolvedValue([]);
    await notifyManagers("w", "a", { title: "x" });
    db.user.findUnique.mockResolvedValue(null);
    await notifyAddress("nobody@example.com", { title: "x" });
    expect(db.notification.createMany).not.toHaveBeenCalled();
  });
});

describe("reading", () => {
  it("names the person in every query, and hides workspaces they are not in", async () => {
    db.notification.findMany.mockResolvedValue([{ id: "1", title: "x", text: null, href: null, readAt: new Date(), createdAt: new Date(0) }]);
    const rows = await listNotifications("me");
    expect(rows[0]).toEqual({ id: "1", title: "x", text: null, href: null, isRead: true, createdAt: new Date(0) });
    expect(db.notification.findMany.mock.calls[0][0].where).toEqual({
      userId: "me",
      OR: [{ workspaceId: null }, { workspace: { members: { some: { userId: "me" } } } }],
    });
  });

  it("marks only the person's own, and refuses nonsense", async () => {
    expect(await markNotificationsRead(["1"])).toEqual({ success: true });
    expect(db.notification.updateMany.mock.calls[0][0].where).toEqual({ userId: "me", id: { in: ["1"] }, readAt: null });
    expect(await markNotificationsRead({ evil: true } as never)).toHaveProperty("error");
    expect(await markNotificationsRead(Array(101).fill("1"))).toHaveProperty("error");
    expect(db.notification.updateMany).toHaveBeenCalledTimes(1);
  });
});

it("says how long ago something was", () => {
  const now = new Date("2027-01-10T12:00:00Z");
  const ago = (minutes: number) => formatAgo(new Date(now.getTime() - minutes * 60_000), now);
  expect([0, 1, 59, 60, 23 * 60, 24 * 60, 3 * 1440, 8 * 1440].map(ago)).toEqual([
    "just now", "1 minute ago", "59 minutes ago", "1 hour ago", "23 hours ago", "yesterday", "3 days ago", "2 Jan 2027",
  ]);
});
