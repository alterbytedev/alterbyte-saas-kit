import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

type Row = Record<string, unknown> & { id: string; status: string; runId: string; done: number };

const { rows, notify, removeNotifications, steps, started, afterwards } = vi.hoisted(() => ({
  rows: [] as Row[],
  notify: vi.fn(),
  removeNotifications: vi.fn(),
  /** What the work does at each step. */
  steps: vi.fn(),
  started: vi.fn(),
  afterwards: [] as (() => Promise<void>)[],
}));

/** A table that knows as much of `where` and `data` as the service uses. */
vi.mock("@/lib/server/prisma", () => {
  const fits = (row: Row, where: Record<string, unknown>) =>
    Object.entries(where).every(([key, wanted]) => {
      const { in: list, not, lt } = Object(wanted) as { in?: unknown[]; not?: unknown; lt?: Date };
      if (list) return list.includes(row[key]);
      if (not !== undefined) return row[key] !== not;
      if (lt) return (row[key] as Date) < lt;
      return row[key] === wanted;
    });
  const find = (where: Record<string, unknown>) => rows.filter((row) => fits(row, where));
  const update = (row: Row, data: Record<string, unknown>) =>
    Object.entries(data).forEach(([key, value]) => (row[key] = typeof Object(value).increment === "number" ? Number(row[key]) + 1 : value));
  const backgroundTask = {
    count: async ({ where }: { where: object }) => find({ ...where }).length,
    create: async ({ data }: { data: object }) => {
      const row = { id: `task${rows.length}`, status: "running", done: 0, error: null, attempt: 1, createdAt: new Date(), ...data } as unknown as Row;
      rows.unshift(row);
      return row;
    },
    findMany: async ({ where }: { where: object }) => find({ ...where }).map((row) => ({ ...row })),
    findFirst: async ({ where }: { where: object }) => (find({ ...where })[0] ? { ...find({ ...where })[0] } : null),
    findUniqueOrThrow: async ({ where }: { where: object }) => ({ ...find({ ...where })[0] }),
    update: async ({ where, data }: { where: object; data: object }) => update(find({ ...where })[0], { ...data }),
    updateMany: async ({ where, data }: { where: object; data: object }) => {
      const found = find({ ...where });
      found.forEach((row) => update(row, { ...data }));
      return { count: found.length };
    },
    deleteMany: vi.fn(),
  };
  const prisma = { backgroundTask, $transaction: (run: (tx: object) => unknown) => run({ backgroundTask }) };
  return { prisma };
});
vi.mock("next/server", async (original) => ({ ...(await original<object>()), after: (work: () => Promise<void>) => afterwards.push(work) }));
vi.mock("@/lib/server/services/notification.service", () => ({ notify, removeNotifications }));
vi.mock("@/lib/server/report-error", () => ({ reportError: vi.fn() }));
vi.mock("@/config/background-tasks", () => {
  const shared = { permission: "app:dashboard", href: "/dashboard/here" };
  return {
    taskKinds: {
      own: { ...shared, title: "Report", steps: 4, input: z.object({ month: z.string("Choose a month") }), run: steps },
      outside: { ...shared, title: "Export", steps: 100, input: z.object({}), start: started },
    },
  };
});

import { RuleError } from "@/lib/server/rules";
import * as service from "@/lib/server/services/background-task.service";
import { runInBackground } from "@/lib/server/task-runner";
import { getPace } from "@/hooks/use-background-tasks";

const me = { tenantId: "t", userId: "me" };
const someoneElse = { tenantId: "t", userId: "other" };
const news = () => notify.mock.calls.map(([, { title }]) => title);
/** What the server does after the answer. */
async function finishWork() {
  for (const work of afterwards.splice(0)) await work();
}
async function start(kind = "own", input: object = { month: "May" }) {
  const run = await service.startTask(me, kind, input);
  runInBackground(run);
  return run;
}

beforeEach(() => {
  vi.resetAllMocks();
  rows.length = 0;
  afterwards.length = 0;
});

describe("own work", () => {
  it("does every step once, in order, and tells it once at the end", async () => {
    await start();
    expect(steps).not.toHaveBeenCalled();
    await finishWork();
    expect(steps.mock.calls.map(([step]) => step)).toEqual([0, 1, 2, 3]);
    expect(steps.mock.calls[0][1]).toMatchObject({ tenantId: "t", userId: "me", input: { month: "May" }, attempt: 1 });
    expect(await service.listTasks(me)).toMatchObject([{ status: "succeeded", done: 4, total: 4 }]);
    expect(notify.mock.calls).toEqual([[["me"], { title: "Report is done", href: "/dashboard/here?task=task0", tenantId: "t" }]]);
  });

  it("pauses after the step that is busy, and goes on from the next", async () => {
    steps.mockImplementation(async (step) => step === 1 && (await service.pauseTask(me, "task0")));
    await start();
    await finishWork();
    expect(rows[0]).toMatchObject({ status: "paused", done: 2 });
    expect(news()).toEqual(["Report is paused"]);

    steps.mockReset();
    runInBackground((await service.resumeTask(me, "task0"))!);
    await finishWork();
    expect(steps.mock.calls.map(([step]) => step)).toEqual([2, 3]);
    expect(rows[0]).toMatchObject({ status: "succeeded", attempt: 1 });
    expect(removeNotifications).toHaveBeenCalledWith("/dashboard/here?task=task0");
  });

  it("says what went wrong, and tries again from there", async () => {
    steps.mockImplementation(async (step, { attempt }) => {
      if (step === 2 && attempt === 1) throw new RuleError("The bank did not answer.");
    });
    await start();
    await finishWork();
    expect(rows[0]).toMatchObject({ status: "failed", done: 2, error: "The bank did not answer." });
    expect(news()).toEqual(["Report did not work"]);
    runInBackground((await service.resumeTask(me, "task0"))!);
    await finishWork();
    expect(rows[0]).toMatchObject({ status: "succeeded", done: 4, attempt: 2, error: null });
  });

  it("keeps the details of an unexpected error to itself", async () => {
    steps.mockRejectedValue(new Error("password=hunter2"));
    await start();
    await finishWork();
    expect(rows[0].error).toBe("Something went wrong. You can try again.");
  });

  it("stops when it is cancelled, without news", async () => {
    steps.mockImplementation(async (step) => step === 0 && (await service.cancelTask(me, "task0")));
    await start();
    await finishWork();
    expect(steps).toHaveBeenCalledTimes(1);
    expect(rows[0].status).toBe("cancelled");
    expect(notify).not.toHaveBeenCalled();
    expect(await service.resumeTask(me, "task0")).toBeNull();
  });

  it("finds a task that nobody works on any more, and tells it once", async () => {
    await start();
    rows[0].aliveUntil = new Date(Date.now() - 1000);
    expect(await service.listTasks(me)).toMatchObject([{ status: "failed", error: service.STOPPED }]);
    await service.listTasks(me);
    expect(news()).toEqual(["Report did not work"]);
    // The old one wakes up after all, but may not touch it any more.
    await service.resumeTask(me, "task0");
    await finishWork();
    expect(rows[0]).toMatchObject({ status: "running", done: 0 });
  });
});

describe("whose it is", () => {
  it("nobody can see or change the task of someone else", async () => {
    await start();
    expect(await service.listTasks(someoneElse)).toEqual([]);
    expect(await service.pauseTask(someoneElse, "task0")).toBe(false);
    expect(await service.cancelTask(someoneElse, "task0")).toBe(false);
    expect(await service.cancelTask({ ...me, tenantId: "another" }, "task0")).toBe(false);
    expect(rows[0].status).toBe("running");
  });

  it("refuses unknown work, wrong input and a fourth at the same time", async () => {
    await expect(service.startTask(me, "toString", {})).rejects.toThrow("does not exist");
    await expect(service.startTask(me, "own", {})).rejects.toThrow("Choose a month");
    await start();
    await start();
    await start();
    await expect(start()).rejects.toThrow("Wait until one is done");
  });

  it("only starts once when two clicks come together", async () => {
    await start();
    await service.pauseTask(me, "task0");
    const both = await Promise.all([service.resumeTask(me, "task0"), service.resumeTask(me, "task0")]);
    expect(both.filter(Boolean)).toHaveLength(1);
  });
});

describe("work of another system", () => {
  it("gets an address and a token, and only that token counts", async () => {
    const run = await start("outside", {});
    await finishWork();
    const { callback } = started.mock.calls[0][0] as { callback: { url: string; token: string } };
    expect(callback.url).toBe("http://localhost:3000/api/tasks/task0/callback");

    const other = service.getCallbackToken({ id: "task1", runId: run.runId });
    for (const wrong of ["", "x", other, callback.token.slice(1)]) {
      expect(await service.receiveCallback("task0", wrong, { status: "succeeded" })).toBe(false);
    }
    expect(await service.receiveCallback("task0", callback.token, { status: "running", done: 60 })).toBe(true);
    // Late, and more than everything.
    await service.receiveCallback("task0", callback.token, { status: "running", done: 40 });
    expect(rows[0].done).toBe(60);
    await service.receiveCallback("task0", callback.token, { status: "succeeded" });
    expect(rows[0]).toMatchObject({ status: "succeeded", done: 100 });
    expect(await service.receiveCallback("task0", callback.token, { status: "failed" })).toBe(false);
    expect(news()).toEqual(["Export is done"]);
  });

  it("cannot be paused, and an old token is useless after a new start", async () => {
    const run = await start("outside", {});
    await expect(service.pauseTask(me, "task0")).rejects.toThrow("Another system");
    const token = service.getCallbackToken(run);
    await service.receiveCallback("task0", token, { status: "failed", error: "Disk full" });
    expect(rows[0].error).toBe("Disk full");
    // It said so itself, so it is over.
    expect(await service.receiveCallback("task0", token, { status: "succeeded" })).toBe(false);
    rows[0].done = 60;
    await service.resumeTask(me, "task0");
    // It starts again, and so does the bar.
    expect(rows[0]).toMatchObject({ status: "running", done: 0, attempt: 2 });
    expect(await service.receiveCallback("task0", token, { status: "succeeded" })).toBe(false);
  });

  it("fails after a long silence, also for the bell, but a late result still counts", async () => {
    const token = service.getCallbackToken(await start("outside", {}));
    rows[0].aliveUntil = new Date(Date.now() - 1000);
    await service.failSilentTasks("other");
    expect(rows[0].status).toBe("running");
    await service.failSilentTasks("me");
    await service.failSilentTasks("me");
    expect(rows[0]).toMatchObject({ status: "failed", error: service.SILENT });
    expect(news()).toEqual(["Export did not work"]);

    expect(await service.receiveCallback("task0", "wrong", { status: "succeeded" })).toBe(false);
    expect(await service.receiveCallback("task0", token, { status: "running", done: 90 })).toBe(true);
    expect(rows[0]).toMatchObject({ status: "running", done: 90, error: null });
    expect(removeNotifications).toHaveBeenLastCalledWith("/dashboard/here?task=task0");
    expect(await service.receiveCallback("task0", token, { status: "succeeded" })).toBe(true);
    expect(news()).toEqual(["Export did not work", "Export is done"]);
  });

  it("does not count a late result after Cancel or Try again", async () => {
    const token = service.getCallbackToken(await start("outside", {}));
    rows[0].aliveUntil = new Date(Date.now() - 1000);
    await service.failSilentTasks("me");
    await service.resumeTask(me, "task0");
    expect(await service.receiveCallback("task0", token, { status: "succeeded" })).toBe(false);
    await service.cancelTask(me, "task0");
    expect(await service.receiveCallback("task0", token, { status: "succeeded" })).toBe(false);
  });

  it("any news keeps it alive, also without progress", async () => {
    const token = service.getCallbackToken(await start("outside", {}));
    rows[0].aliveUntil = new Date(Date.now() + 1000);
    await service.receiveCallback("task0", token, { status: "running" });
    expect(Number(rows[0].aliveUntil)).toBeGreaterThan(Date.now() + 50 * 60_000);
  });
});

it("an hour of waiting takes a few hundred requests, not thousands", () => {
  let requests = 0;
  for (let waited = 0; waited < 3_600_000; waited += getPace(waited)) requests++;
  expect(requests).toBeLessThan(350);
  expect(getPace(10_000)).toBe(1000);
});
