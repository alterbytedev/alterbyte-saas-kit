import "server-only";

import { createHash } from "node:crypto";
import type { Prisma } from "@/generated/prisma";
import { env } from "@/config/env";
import type { Breadcrumb } from "@/lib/error-report";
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
  user?: { id: string; role: string } | null;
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
      userRole: context.user?.role,
      userAgent: context.userAgent?.slice(0, 300),
      breadcrumbs: context.breadcrumbs?.map(({ at, text }) => ({ at, text: redact(text) })),
      release: env.VERCEL_GIT_COMMIT_SHA,
      environment: env.VERCEL_ENV ?? env.NODE_ENV,
    },
  });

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

export async function listErrorIssues(): Promise<ErrorIssueRow[]> {
  const issues = await prisma.errorIssue.findMany({
    orderBy: { lastSeenAt: "desc" },
    take: MAX_ISSUES,
    include: {
      events: { orderBy: { createdAt: "desc" }, select: { code: true, path: true, userId: true } },
    },
  });
  const emails = await getEmails(issues.flatMap(({ events }) => events.map(({ userId }) => userId)));

  return issues.map(({ events, ...issue }) => ({
    id: issue.id,
    source: issue.source,
    name: issue.name,
    message: issue.message,
    location: issue.location,
    route: issue.route,
    count: issue.count,
    lastSeenAt: issue.lastSeenAt,
    resolved: issue.resolvedAt !== null,
    /** What the search box also looks in: codes, addresses and people. */
    keywords: events
      .flatMap(({ code, path, userId }) => [code, path, userId && emails.get(userId)])
      .filter(Boolean)
      .join(" "),
  }));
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

export type ErrorIssueDetails = NonNullable<Awaited<ReturnType<typeof getErrorIssue>>>;
