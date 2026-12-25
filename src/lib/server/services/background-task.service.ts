import "server-only";

import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { taskKinds } from "@/config/background-tasks";
import { env } from "@/config/env";
import type { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/server/prisma";
import { changeWithRules, RuleError } from "@/lib/server/rules";
import type { TaskKind } from "@/lib/server/task-kind";
import type { BackgroundTaskRow, BackgroundTaskStatus } from "@/lib/types";
import { daysFromNow } from "@/lib/utils";
import type { TaskCallback } from "@/lib/validation/background-task";
import { notify, removeNotifications } from "./notification.service";

const MAX_RUNNING = 3;
const MAX_SHOWN = 20;
const KEEP_DAYS = 30;
export const STOPPED = "The server stopped before this was finished. Try again goes on where it was.";
/** Also how a late answer is recognised: only a task that failed with this can still finish. */
export const SILENT = "The other system was not heard from for too long. Try again starts it again.";

/** Whose tasks. Both come from the session, never from the request. */
interface Owner {
  tenantId: string;
  userId: string;
}

/** One start of a task. Only whoever holds the newest one may change its progress. */
export interface Run {
  id: string;
  runId: string;
}

export function getTaskKind(name: string): TaskKind {
  // A name such as "toString" is not one of ours.
  if (!Object.hasOwn(taskKinds, name)) throw new RuleError("This task does not exist any more.");
  return taskKinds[name];
}

const isOwnWork = (kind: TaskKind) => "run" in kind;
const getSilence = (kind: TaskKind) => (isOwnWork(kind) ? STOPPED : SILENT);

function getAliveUntil(kind: TaskKind): Date {
  return new Date(Date.now() + (kind.patience ?? (isOwnWork(kind) ? 2 : 60)) * 60_000);
}

/** Each task has an address of its own, so its older news can be replaced. */
const getHref = (kind: TaskKind, id: string) => `${kind.href}?task=${id}`;

/** Only when it is over or waits for the person. Replaces what was said about this task before. */
async function tell(task: Owner & { id: string; kind: string; done: number; total: number; error: string | null }, status: "succeeded" | "failed" | "paused") {
  const kind = getTaskKind(task.kind);
  const href = getHref(kind, task.id);
  const news = {
    succeeded: { title: `${kind.title} is done` },
    failed: { title: `${kind.title} did not work`, text: task.error ?? undefined },
    paused: { title: `${kind.title} is paused`, text: `${task.done} of ${task.total} steps are done. It goes on when you resume it.` },
  }[status];
  await removeNotifications(href);
  await notify([task.userId], { ...news, href, tenantId: task.tenantId });
}

export async function startTask(owner: Owner, name: string, given: unknown): Promise<Run> {
  const kind = getTaskKind(name);
  const parsed = kind.input.safeParse(given ?? {});
  if (!parsed.success) throw new RuleError(parsed.error.issues[0].message);
  const runId = randomUUID();
  const { id } = await changeWithRules(async (tx) => {
    if ((await tx.backgroundTask.count({ where: { ...owner, status: "running" } })) >= MAX_RUNNING) {
      throw new RuleError(`${MAX_RUNNING} tasks are running. Wait until one is done.`);
    }
    await tx.backgroundTask.deleteMany({ where: { ...owner, status: { not: "running" }, createdAt: { lt: daysFromNow(-KEEP_DAYS) } } });
    return tx.backgroundTask.create({
      data: {
        ...owner,
        kind: name,
        input: parsed.data as Prisma.InputJsonValue,
        total: typeof kind.steps === "function" ? kind.steps(parsed.data) : kind.steps,
        runId,
        aliveUntil: getAliveUntil(kind),
      },
      select: { id: true },
    });
  });
  return { id, runId };
}

/**
 * For the bell, so the person also hears it on another page. Looks in every tenant,
 * because the news of all of them is in the same bell.
 */
export async function failSilentTasks(userId: string): Promise<void> {
  const rows = await prisma.backgroundTask.findMany({ where: { userId, status: "running", aliveUntil: { lt: new Date() } }, take: MAX_SHOWN });
  const known = rows.filter(({ kind }) => Object.hasOwn(taskKinds, kind));
  await Promise.all(known.map((row) => failRun(row, getSilence(taskKinds[row.kind]))));
}

/** Newest first. Also finds the ones that nobody works on any more, because the server stopped. */
export async function listTasks(owner: Owner): Promise<BackgroundTaskRow[]> {
  const found = await prisma.backgroundTask.findMany({ where: owner, orderBy: { createdAt: "desc" }, take: MAX_SHOWN });
  const rows = found.filter(({ kind }) => Object.hasOwn(taskKinds, kind));
  const gone = rows.filter(({ status, aliveUntil }) => status === "running" && aliveUntil < new Date());
  const failed = await Promise.all(gone.map((row) => failRun(row, getSilence(taskKinds[row.kind]))));
  const wasGone = new Set(gone.filter((_, index) => failed[index]).map(({ id }) => id));

  return rows.map(({ id, kind, status, done, total, error, createdAt }) => ({
    id,
    title: taskKinds[kind].title,
    status: wasGone.has(id) ? "failed" : (status as BackgroundTaskStatus),
    done,
    total,
    error: wasGone.has(id) ? getSilence(taskKinds[kind]) : error,
    canPause: isOwnWork(taskKinds[kind]),
    createdAt,
  }));
}

/** The step that is busy is finished first. False when there is nothing to pause. */
export async function pauseTask(owner: Owner, id: string): Promise<boolean> {
  const task = await prisma.backgroundTask.findFirst({ where: { id, ...owner, status: "running" } });
  if (!task) return false;
  if (!isOwnWork(getTaskKind(task.kind))) throw new RuleError("Another system does this work, so it cannot be paused here.");
  const { count } = await prisma.backgroundTask.updateMany({ where: { id, status: "running" }, data: { status: "paused" } });
  if (count > 0) await tell(task, "paused");
  return count > 0;
}

/**
 * Goes on after a pause or a failure, from the first step that is not done. Another
 * system starts again, so its bar does too. Null when it was going on already.
 */
export async function resumeTask(owner: Owner, id: string): Promise<Run | null> {
  const task = await prisma.backgroundTask.findFirst({ where: { id, ...owner, status: { in: ["paused", "failed"] } } });
  if (!task) return null;
  const kind = getTaskKind(task.kind);
  const runId = randomUUID();
  const { count } = await prisma.backgroundTask.updateMany({
    // Two clicks at once: only the first one finds the old run.
    where: { id, runId: task.runId, status: task.status },
    data: {
      status: "running",
      error: null,
      runId,
      aliveUntil: getAliveUntil(kind),
      ...(task.status === "failed" && { attempt: { increment: 1 } }),
      ...(!isOwnWork(kind) && { done: 0 }),
    },
  });
  if (count === 0) return null;
  await removeNotifications(getHref(kind, id));
  return { id, runId };
}

/** For good. The person did it, so there is no notification. */
export async function cancelTask(owner: Owner, id: string): Promise<boolean> {
  const { count } = await prisma.backgroundTask.updateMany({
    where: { id, ...owner, status: { in: ["running", "paused", "failed"] } },
    data: { status: "cancelled", error: null },
  });
  return count > 0;
}

/** What there is to do, or null when this run has to stop: paused, cancelled, or started again by another. */
export function readRun({ id, runId }: Run) {
  return prisma.backgroundTask.findFirst({ where: { id, runId, status: "running" } });
}

/** Also saves a step that was finished after someone pressed Pause, so it is not done again. */
export async function saveProgress({ id, runId }: Run, done: number, kind: TaskKind): Promise<void> {
  await prisma.backgroundTask.updateMany({ where: { id, runId }, data: { done, aliveUntil: getAliveUntil(kind) } });
}

export async function finishRun({ id, runId }: Run): Promise<boolean> {
  const { count } = await prisma.backgroundTask.updateMany({ where: { id, runId, status: "running" }, data: { status: "succeeded" } });
  if (count === 0) return false;
  const task = await prisma.backgroundTask.findUniqueOrThrow({ where: { id } });
  // Another system does not have to say 100% first.
  if (task.done < task.total) await prisma.backgroundTask.update({ where: { id }, data: { done: task.total } });
  await tell(task, "succeeded");
  return true;
}

/** `error` is shown to the person. */
export async function failRun({ id, runId }: Run, error: string): Promise<boolean> {
  const { count } = await prisma.backgroundTask.updateMany({ where: { id, runId, status: "running" }, data: { status: "failed", error: error.slice(0, 300) } });
  if (count === 0) return false;
  await tell(await prisma.backgroundTask.findUniqueOrThrow({ where: { id } }), "failed");
  return true;
}

/** Proves that the other system was given this start of this task. "Try again" makes another one, so an old one is useless. */
export function getCallbackToken({ id, runId }: Run): string {
  return createHmac("sha256", env.BETTER_AUTH_SECRET).update(`task-callback:${id}:${runId}`).digest("base64url");
}

/** The other system was only late. Its work counts after all, so nobody waits an hour for nothing. */
async function wakeUp({ id, runId }: Run, kind: TaskKind): Promise<boolean> {
  const { count } = await prisma.backgroundTask.updateMany({
    where: { id, runId, status: "failed", error: SILENT },
    data: { status: "running", error: null, aliveUntil: getAliveUntil(kind) },
  });
  if (count > 0) await removeNotifications(getHref(kind, id));
  return count > 0;
}

/** News from another system. False when the token is wrong or the task is over: it does not say which. */
export async function receiveCallback(id: string, token: string, { status, done, error }: TaskCallback): Promise<boolean> {
  const task = await prisma.backgroundTask.findFirst({ where: { id, status: { in: ["running", "failed"] } } });
  const expected = Buffer.from(getCallbackToken({ id, runId: task?.runId ?? "" }));
  const given = Buffer.from(token);
  if (!task || given.length !== expected.length || !timingSafeEqual(given, expected)) return false;
  const kind = getTaskKind(task.kind);
  if (task.status === "failed" && !(await wakeUp(task, kind))) return false;
  if (status === "succeeded") return finishRun(task);
  if (status === "failed") return failRun(task, error ?? "The other system could not finish this.");
  // Messages can arrive in another order than they were sent. The bar never goes back.
  await saveProgress(task, Math.max(task.done, Math.min(done ?? 0, task.total)), kind);
  return true;
}
