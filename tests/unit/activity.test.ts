import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, reportError } = vi.hoisted(() => ({
  db: { activityLog: { create: vi.fn(), deleteMany: vi.fn(), findMany: vi.fn(), count: vi.fn() }, $queryRaw: vi.fn() },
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
  const at = (n: number) => ({ id: `e${n}`, actor: "a", summary: "s", createdAt: new Date(Date.UTC(2026, 11, 21, 0, 0, 0) - n * 1000) });
  /** `n` entries, newest first, as the database gives them. */
  const entries = (n: number, from = 0) => Array.from({ length: n }, (_, i) => at(from + i));
  const cursor = (n: number) => `${at(n).createdAt.toISOString()}_e${n}`;
  const first = () => db.activityLog.findMany.mock.calls.at(-1)![0];
  const sql = () => db.$queryRaw.mock.calls.at(-1)![0] as { sql: string; values: unknown[] };

  it("reads the first page of the workspace, one row more than shown, and never counts", async () => {
    db.activityLog.findMany.mockResolvedValue(entries(ACTIVITY_PAGE_SIZE + 1));
    const result = await listActivity("c");
    expect(first().where).toEqual({ workspaceId: "c" });
    expect(first().take).toBe(ACTIVITY_PAGE_SIZE + 1);
    expect(first().orderBy).toEqual([{ createdAt: "desc" }, { id: "desc" }]);
    expect(result.items).toHaveLength(ACTIVITY_PAGE_SIZE);
    expect(result.olderCursor).toBe(cursor(ACTIVITY_PAGE_SIZE - 1));
    expect(result.newerCursor).toBeUndefined();
    expect(db.activityLog.count).not.toHaveBeenCalled();
  });

  it("has no older page when the rows run out", async () => {
    db.activityLog.findMany.mockResolvedValue(entries(3));
    const result = await listActivity("c");
    expect(result.items).toHaveLength(3);
    expect(result.olderCursor).toBeUndefined();
  });

  it("goes to older entries from a cursor with a row comparison, and passes values as parameters", async () => {
    db.$queryRaw.mockResolvedValue(entries(ACTIVITY_PAGE_SIZE, 30));
    const result = await listActivity("c", { before: cursor(29) });
    expect(sql().sql).toContain('("createdAt", id) <');
    expect(sql().sql).toContain("DESC");
    expect(sql().sql).not.toContain("c'"); // nothing typed into the text
    expect(sql().values).toEqual(["c", at(29).createdAt.toISOString(), "e29", ACTIVITY_PAGE_SIZE + 1]);
    expect(result.newerCursor).toBe(cursor(30));
    expect(result.olderCursor).toBeUndefined();
  });

  it("goes back to newer entries, still shown newest first", async () => {
    db.$queryRaw.mockResolvedValue(entries(ACTIVITY_PAGE_SIZE + 1, 5).reverse());
    const result = await listActivity("c", { after: cursor(30) });
    expect(sql().sql).toContain('("createdAt", id) >');
    expect(sql().sql).toContain("ASC");
    const times = result.items.map((entry) => entry.createdAt.getTime());
    expect(times).toEqual([...times].sort((x, y) => y - x));
    expect(result.olderCursor).toBeDefined();
    expect(result.newerCursor).toBeDefined();
  });

  it("ignores a cursor that is not one, and falls back to the first page when it finds nothing", async () => {
    db.activityLog.findMany.mockResolvedValue(entries(2));
    await listActivity("c", { before: "'; drop table", after: "2026-13-99T00:00:00Z_x" });
    expect(db.$queryRaw).not.toHaveBeenCalled();
    expect(first().where).toEqual({ workspaceId: "c" });

    db.$queryRaw.mockResolvedValueOnce([]);
    expect((await listActivity("c", { before: cursor(99) })).items).toHaveLength(2);
    expect(db.activityLog.findMany).toHaveBeenCalledTimes(2);
  });
});
