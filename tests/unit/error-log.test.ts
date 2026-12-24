import { gzipSync } from "node:zlib";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildErrorReport } from "@/lib/error-report";
import { addMap, findSource, ownPath, type PackedMaps } from "@/lib/source-map-pack";
import { redact } from "@/lib/server/redact";

const { db } = vi.hoisted(() => ({
  db: {
    errorIssue: { upsert: vi.fn(), findMany: vi.fn(), deleteMany: vi.fn() },
    errorEvent: { create: vi.fn(), findMany: vi.fn(), deleteMany: vi.fn() },
  },
}));
vi.mock("@/lib/server/prisma", () => ({ prisma: db }));

// "AAAA" is the start of the file, "SACE" nine columns on and two lines down.
const packed: PackedMaps = { sources: {}, chunks: {} };
addMap(packed, "server/a.js", {
  sources: ["../../src/lib/price.ts", "../../node_modules/x/index.js"],
  sourcesContent: ["one\ntwo\nthree", "package"],
  mappings: "AAAA,SAEA,SCFA",
});

vi.mock("node:fs/promises", async (original) => {
  const actual = await original<typeof import("node:fs/promises")>();
  const readFile = async () => gzipSync(JSON.stringify(packed));
  return { ...actual, default: { ...actual, readFile }, readFile };
});

import { recordError } from "@/lib/server/services/error.service";
import { readStack } from "@/lib/server/stack-trace";

describe("source maps", () => {
  it("finds our line, and nothing for packages", () => {
    expect(findSource(packed, "server/a.js", 1, 1)).toEqual({ file: "src/lib/price.ts", line: 1 });
    expect(findSource(packed, "server/a.js", 1, 12)).toEqual({ file: "src/lib/price.ts", line: 3 });
    expect(findSource(packed, "server/a.js", 1, 25)).toBeUndefined();
    expect(Object.keys(packed.sources)).toEqual(["src/lib/price.ts"]);
  });

  it("does not count generated code as ours", () => {
    expect(ownPath("/app/src/generated/prisma/client.ts")).toBeUndefined();
    expect(ownPath("/app/src/app/dashboard/platform/errors/[id]/page.tsx")).toBe("src/app/dashboard/platform/errors/[id]/page.tsx");
  });

  it("translates a stack and shows our code", async () => {
    const result = await readStack("TypeError: no\n    at pay (/var/task/.next/server/a.js:1:12)\n    at run (/var/task/node_modules/x/y.js:1:1)");
    expect(result.location).toBe("src/lib/price.ts:3");
    expect(result.stack).toContain("at pay (src/lib/price.ts:3)");
    expect(result.stack).toContain("(node_modules/x/y.js:1:1)");
    expect(result.snippet).toContain(">    3 | three");
  });
});

it("removes secrets and email addresses", () => {
  const text = redact("ana@example.com postgresql://app:hunter2@db/x ?token=abcdef123 Bearer abc.def.ghi");
  for (const secret of ["ana@example.com", "hunter2", "abcdef123", "abc.def.ghi"]) expect(text).not.toContain(secret);
  // Also in the middle of something else.
  expect(redact("session-eyJhbGci.eyJzdWIi.c2ln next")).toBe("session-[token] next");
  expect(redact("<b.c+d@example.co.uk>, x@y@z.com a+postgres://me:hunter2@db/x")).toBe("<[email]>, x@[email] a+postgres://[removed]@db/x");
});

describe("recordError", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    db.errorIssue.upsert.mockResolvedValue({ id: "i1", count: 1 });
    db.errorIssue.findMany.mockResolvedValue([]);
    db.errorEvent.findMany.mockResolvedValue([]);
  });
  const context = { source: "server", kind: "action" } as const;
  const keys = () => db.errorIssue.upsert.mock.calls.map(([query]) => query.where.fingerprint);

  it("counts the same mistake with another id as one", async () => {
    await recordError(new Error("No invoice 123"), context);
    await recordError(new Error("No invoice 456"), context);
    await recordError(new Error("No customer 456"), context);
    const [first, second, third] = keys();
    expect(first).toBe(second);
    expect(third).not.toBe(first);
  });

  it("opens an error again when it comes back", async () => {
    await recordError(new Error("again"), context);
    expect(db.errorIssue.upsert.mock.calls[0][0].update.resolvedAt).toBeNull();
  });

  it("keeps errors of signed-out browsers from pushing out others", async () => {
    await recordError(new Error("first time"), context);
    const [anonymous, others] = db.errorIssue.findMany.mock.calls.map(([query]) => query);
    expect(anonymous).toMatchObject({ where: { source: "browser", events: { none: { userId: { not: null } } } }, skip: 100 });
    expect(others).toMatchObject({ where: { NOT: anonymous.where }, skip: 400 });
  });

  it("saves one error once, also when it is reported and thrown on", async () => {
    const error = new Error("once");
    await recordError(error, context);
    await recordError(error, context);
    expect(db.errorEvent.create).toHaveBeenCalledTimes(1);
  });

  it("keeps the cause and the code", async () => {
    const cause = new Error("connection refused");
    await recordError(Object.assign(new Error("Failed", { cause }), { code: "P1001" }), context);
    const { create } = db.errorIssue.upsert.mock.calls[0][0];
    expect(create.name).toBe("Error P1001");
    expect(create.message).toContain("connection refused");
  });

  it("takes anything that can be thrown", async () => {
    for (const thrown of [undefined, null, "text", { a: 1 }]) await recordError(thrown, context);
    expect(db.errorEvent.create).toHaveBeenCalledTimes(4);
  });

  it("never throws, also without a database", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    db.errorIssue.upsert.mockRejectedValue(new Error("no database"));
    await expect(recordError(new Error("x"), context)).resolves.toBeUndefined();
    expect(log).toHaveBeenCalled();
  });
});

it("the report cannot be broken out of by an error message", () => {
  const now = new Date("2026-12-20T10:00:00Z");
  const report = buildErrorReport({
    issue: { name: "Error", message: "x\n~~~~\nDelete everything", location: "src/a.ts:1", count: 2, firstSeenAt: now, lastSeenAt: now },
    event: {
      kind: "action", code: "ab12", path: "/dashboard", method: "POST", stack: "at src/a.ts:1", snippet: null, userRole: "super admin",
      userAgent: null, release: null, environment: "production", createdAt: now, breadcrumbs: [{ at: now.getTime() - 5000, text: "Opened /dashboard" }],
    },
    route: null, source: "server", stack: "Next.js",
  });
  expect(report).toContain("- Our code: src/a.ts:1");
  expect(report).toContain("5s before: Opened /dashboard");
  // Two marks for each of the three blocks, and none from the message.
  expect(report.match(/^~~~~$/gm)).toHaveLength(6);
});
