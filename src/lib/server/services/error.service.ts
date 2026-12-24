import "server-only";

import { createHash } from "node:crypto";
import type { Prisma } from "@/generated/prisma";
import { env } from "@/config/env";
import type { Breadcrumb } from "@/lib/error-report";
import type { ListQuery } from "@/lib/server/api-helpers";
import { redact } from "@/lib/server/redact";
import { prisma } from "@/lib/server/prisma";
import { readStack } from "@/lib/server/stack-trace";
import type { ErrorIssueRow } from "@/lib/types";
import { daysFromNow } from "@/lib/utils";

/** Enough to see a pattern, without one error filling the database. */
const EVENTS_PER_ISSUE = 20;
const MAX_ISSUES = 500;
/** Part of it for errors that only signed-out browsers sent. Anyone can send those, so they never push out others. */
const MAX_ANONYMOUS_ISSUES = 100;
const KEEP_DAYS = 90;

export interface ErrorContext {
  source: "server" | "browser";
  /** What was running: "render", "action", "route", "browser", "email"… */
  kind: string;
  /** Code the user sees on the error page. */
  code?: string;
  path?: string;
  method?: string;
  /** Route file, such as `/dashboard/admin/[id]`. */
  route?: string;
  user?: { id: string; superAdmin: boolean } | null;
  userAgent?: string | null;
  breadcrumbs?: Breadcrumb[];
}

interface Described {
  name: string;
  message: string;
  stack: string;
}

function describe(error: unknown): Described {
  if (!(error instanceof Error)) {
    const { name, message, stack } = (error ?? {}) as Partial<Described>;
    return {
      name: typeof name === "string" ? name : "Error",
      message: typeof message === "string" ? message : `Thrown value: ${String(error)}`,
      stack: typeof stack === "string" ? stack : "",
    };
  }
  let message = error.message.trim();
  let stack = error.stack ?? "";
  // The cause often says what really went wrong.
  for (let cause = error.cause, depth = 0; cause instanceof Error && depth < 3; cause = cause.cause, depth += 1) {
    message += `\nCaused by ${cause.name}: ${cause.message}`;
    stack += `\nCaused by: ${cause.stack ?? cause.message}`;
  }
  // The code of a database or network error, such as P2002, says more than its name.
  const { code } = error as { code?: unknown };
  return { name: typeof code === "string" ? `${error.name} ${code}` : error.name, message, stack };
}

/** The same mistake with another id or number is still the same mistake. */
function fingerprint(source: string, name: string, message: string, place: string): string {
  const shape = message.replace(/[\w-]*\d[\w-]*/g, "#");
  return createHash("sha256").update([source, name, shape, place].join("|")).digest("hex");
}

async function save(error: unknown, context: ErrorContext): Promise<void> {
  const described = describe(error);
  // Translate first: the file names must not be mistaken for something secret.
  const { stack, location, snippet } = await readStack(described.stack);
  const name = described.name.slice(0, 100);
  const message = redact(described.message).slice(0, 2000);
  const path = context.path && redact(context.path).slice(0, 500);
  const place = location?.replace(/:\d+$/, "") ?? context.route ?? context.kind;
  const key = fingerprint(context.source, name, message, place);

  const issue = await prisma.errorIssue.upsert({
    where: { fingerprint: key },
    create: { fingerprint: key, source: context.source, name, message, location, route: context.route },
    // Seen again after it was marked as fixed: it is open again.
    update: { count: { increment: 1 }, lastSeenAt: new Date(), resolvedAt: null, message, location, route: context.route },
  });
  await prisma.errorEvent.create({
    data: {
      issueId: issue.id,
      code: context.code,
      kind: context.kind,
      path,
      method: context.method,
      stack: redact(stack).slice(0, 8000),
      snippet: snippet?.slice(0, 6000),
      userId: context.user?.id,
      userRole: context.user && (context.user.superAdmin ? "super admin" : "user"),
      userAgent: context.userAgent?.slice(0, 300),
      breadcrumbs: context.breadcrumbs?.map(({ at, text }) => ({ at, text: redact(text) })),
      release: env.VERCEL_GIT_COMMIT_SHA,
      environment: env.VERCEL_ENV ?? env.NODE_ENV,
    },
  });

  // All: only what is beyond the number that is kept, usually one.
  const old = await prisma.errorEvent.findMany({
    where: { issueId: issue.id },
    orderBy: { createdAt: "desc" },
    skip: EVENTS_PER_ISSUE,
    select: { id: true },
  });
  if (old.length > 0) await prisma.errorEvent.deleteMany({ where: { id: { in: old.map(({ id }) => id) } } });
  if (issue.count === 1) await removeOldIssues();
}

async function removeOldIssues(): Promise<void> {
  const limit = daysFromNow(-KEEP_DAYS);
  const anonymous = { source: "browser", events: { none: { userId: { not: null } } } };
  const beyond = (where: Prisma.ErrorIssueWhereInput, skip: number) =>
    // All: only what is beyond the number that is kept.
    prisma.errorIssue.findMany({ where, orderBy: { lastSeenAt: "desc" }, skip, select: { id: true } });
  const extra = (
    await Promise.all([
      beyond(anonymous, MAX_ANONYMOUS_ISSUES),
      beyond({ NOT: anonymous }, MAX_ISSUES - MAX_ANONYMOUS_ISSUES),
    ])
  ).flat();
  await prisma.errorIssue.deleteMany({
    where: { OR: [{ lastSeenAt: { lt: limit } }, { id: { in: extra.map(({ id }) => id) } }] },
  });
}

/** Errors that were saved already, so one that is reported and thrown on counts once. */
const saved = new WeakSet<object>();

/** Saves an error in the error log. Never throws: logging must not break the app. */
export async function recordError(error: unknown, context: ErrorContext): Promise<void> {
  if (typeof error === "object" && error !== null) {
    if (saved.has(error)) return;
    saved.add(error);
  }
  try {
    await save(error, context);
  } catch (failure) {
    // The database may be the problem. The host's own log still has it.
    console.error("[error-log] could not save an error:", failure, "\nThe error was:", error);
  }
}

export const ERROR_SORT_FIELDS = ["lastSeenAt", "message", "location", "count"] as const;

export interface ErrorQuery extends ListQuery<(typeof ERROR_SORT_FIELDS)[number]> {
  resolved?: boolean;
  source?: "server" | "browser";
}

/** Finds an error by its text, by the ID a person was shown, or by who and where. */
async function matching(search: string): Promise<Prisma.ErrorIssueWhereInput> {
  const contains = { contains: search, mode: "insensitive" as const };
  const people = await prisma.user.findMany({ where: { email: contains }, select: { id: true }, take: 100 });
  return {
    OR: [
      { name: contains },
      { message: contains },
      { location: contains },
      { route: contains },
      { events: { some: { OR: [{ code: contains }, { path: contains }, { userId: { in: people.map(({ id }) => id) } }] } } },
    ],
  };
}

export async function listErrorPage({ skip, take, sort, order, search, resolved, source }: ErrorQuery) {
  const where: Prisma.ErrorIssueWhereInput = {
    ...(search && (await matching(search))),
    ...(resolved !== undefined && { resolvedAt: resolved ? { not: null } : null }),
    source,
  };
  const [issues, total] = await Promise.all([
    prisma.errorIssue.findMany({
      where,
      orderBy: [sort === "location" ? { location: { sort: order, nulls: "last" } } : { [sort]: order }, { id: "asc" }],
      skip,
      take,
      select: { id: true, name: true, message: true, location: true, route: true, count: true, lastSeenAt: true, resolvedAt: true },
    }),
    prisma.errorIssue.count({ where }),
  ]);
  const items: ErrorIssueRow[] = issues.map(({ resolvedAt, ...issue }) => ({ ...issue, resolved: resolvedAt !== null }));
  return { items, total };
}

export async function getErrorIssue(id: string) {
  const issue = await prisma.errorIssue.findUnique({
    where: { id },
    include: { events: { orderBy: { createdAt: "desc" } } },
  });
  if (!issue) return null;
  const emails = await getEmails(issue.events.map(({ userId }) => userId));
  return {
    ...issue,
    events: issue.events.map((event) => ({
      ...event,
      breadcrumbs: (event.breadcrumbs ?? []) as unknown as Breadcrumb[],
      userEmail: event.userId ? emails.get(event.userId) : undefined,
    })),
  };
}

async function getEmails(ids: (string | null)[]): Promise<Map<string, string>> {
  const known = [...new Set(ids.filter((id): id is string => id !== null))];
  if (known.length === 0) return new Map();
  // All: as many as were asked for.
  const users = await prisma.user.findMany({
    where: { id: { in: known } },
    select: { id: true, email: true },
  });
  return new Map(users.map(({ id, email }) => [id, email]));
}

/** False when the error no longer exists. */
export async function setErrorResolved(id: string, resolved: boolean): Promise<boolean> {
  const { count } = await prisma.errorIssue.updateMany({
    where: { id },
    data: { resolvedAt: resolved ? new Date() : null },
  });
  return count > 0;
}
