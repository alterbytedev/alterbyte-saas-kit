import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, reportError } = vi.hoisted(() => ({
  db: { activityLog: { create: vi.fn(), deleteMany: vi.fn(), findMany: vi.fn(), count: vi.fn() } },
  reportError: vi.fn(),
}));
vi.mock("@/lib/server/prisma", () => ({ prisma: db }));
vi.mock("@/lib/server/report-error", () => ({ reportError }));

import { ACTIVITY_PAGE_SIZE, ACTIVITY_RETENTION_DAYS, listActivity, logActivity } from "@/lib/server/services/activity.service";

const user = { id: "u1", email: "ana@example.com" };
const company = { workspace: { id: "c", kind: "company" as const }, user };

beforeEach(() => {
  vi.resetAllMocks();
  db.activityLog.findMany.mockResolvedValue([]);
  db.activityLog.count.mockResolvedValue(0);
});

describe("logActivity", () => {
  it("writes who, what and where for a company workspace", async () => {
    await logActivity(company, "member.removed", "removed bo@example.com");
    expect(db.activityLog.create).toHaveBeenCalledWith({
      data: { workspaceId: "c", actor: "ana@example.com", actorId: "u1", action: "member.removed", summary: "removed bo@example.com" },
    });
  });

  it("keeps nothing for a personal workspace", async () => {
    await logActivity({ ...company, workspace: { id: "p", kind: "personal" } }, "project.created", "x");
    expect(db.activityLog.create).not.toHaveBeenCalled();
  });

  it("deletes old entries of that workspace only, older than the retention time", async () => {
    await logActivity(company, "a.b", "x");
    const { where } = db.activityLog.deleteMany.mock.calls[0][0];
    expect(where.workspaceId).toBe("c");
    const age = Date.now() - where.createdAt.lt.getTime();
    expect(Math.abs(age - ACTIVITY_RETENTION_DAYS * 86_400_000)).toBeLessThan(5_000);
  });

  it("cuts a long sentence, and a failure is reported and never thrown", async () => {
    await logActivity(company, "a.b", "x".repeat(500));
    expect(db.activityLog.create.mock.calls[0][0].data.summary).toHaveLength(200);

    db.activityLog.create.mockRejectedValue(new Error("database down"));
    await expect(logActivity(company, "a.b", "x")).resolves.toBeUndefined();
    expect(reportError).toHaveBeenCalledWith(expect.any(Error), "activity-log");
  });
});

describe("listActivity", () => {
  it("is scoped to the workspace, newest first, one page at a time", async () => {
    db.activityLog.count.mockResolvedValue(60);
    const result = await listActivity("c", 3);
    const [{ where, orderBy, skip, take }] = db.activityLog.findMany.mock.calls[0];
    expect(where).toEqual({ workspaceId: "c" });
    expect(orderBy[0]).toEqual({ createdAt: "desc" });
    expect([skip, take]).toEqual([2 * ACTIVITY_PAGE_SIZE, ACTIVITY_PAGE_SIZE]);
    expect(db.activityLog.count).toHaveBeenCalledWith({ where: { workspaceId: "c" } });
    expect(result.pageCount).toBe(3);
  });

  it("treats a page below 1 as the first and a page past the end as the last", async () => {
    await listActivity("c", -4);
    expect(db.activityLog.findMany.mock.calls[0][0].skip).toBe(0);

    db.activityLog.count.mockResolvedValue(60);
    expect((await listActivity("c", 999)).page).toBe(3);
    expect(db.activityLog.findMany.mock.calls[1][0].skip).toBe(2 * ACTIVITY_PAGE_SIZE);
  });
});
