import { expect } from "vitest";
import type { Measured } from "./database-watch";

/** What a page or function may cost, with the thousands of rows of fill.sql. The reasons are in docs/ai/speed.md. */
export interface Limits {
  /** Questions to the database that wait for each other. */
  steps: number;
  /** All questions to the database. One per row in a list goes far above this. */
  queries: number;
  /** The slowest question, in milliseconds. High, so a slower computer passes too; `scans` is stricter. */
  slowest: number;
  /** Large tables that may be read completely, because it cannot be done another way. */
  scans: string[];
}

export interface PageLimits extends Limits {
  /** The page itself, in kB. */
  html: number;
  /** JavaScript a first visit downloads, in kB as sent (gzip). */
  js: number;
}

export const PAGE: PageLimits = { steps: 6, queries: 16, slowest: 100, scans: [], html: 300, js: 350 };
export const API: Limits = { steps: 9, queries: 16, slowest: 100, scans: [] };
export const READ: Limits = { steps: 3, queries: 6, slowest: 100, scans: [] };
/** A change checks its rules one after the other in a transaction, and begin and commit count too. */
export const CHANGE: Limits = { steps: 14, queries: 14, slowest: 100, scans: [] };

/** Only with a reason that stays true. Slower without a good reason is what this has to stop. */
export const PAGE_EXCEPTIONS: Record<string, Partial<PageLimits>> = {
  // Seven figures at the same time, and the newest accounts with their tenant.
  "/dashboard": { steps: 7, queries: 20, scans: ["User", "Tenant", "TenantMember"] },
  // Counts the people without a tenant. Only super admins open it.
  "/dashboard/platform/site": { scans: ["User", "TenantMember"] },
  // The error, its events, and then the addresses of the people in them.
  "/dashboard/platform/errors/[id]": { steps: 7 },
  // samples:start
  // The two pages that hold an editor.
  "/dashboard/samples/article": { js: 500 },
  "/dashboard/samples/writing": { js: 500 },
  // samples:end
};

/** A total, and a search for a part of a word, look at every row. Only super admins ask for these. */
export const API_EXCEPTIONS: Record<string, Partial<Limits>> = {
  "/api/platform/errors": { scans: ["ErrorEvent"] },
  "/api/platform/tenants": { scans: ["Tenant", "TenantMember"] },
  "/api/platform/users": { scans: ["User"] },
};

const ADVICE: Record<Exclude<keyof PageLimits, "scans">, string> = {
  steps: "ask the database at the same time with Promise.all",
  queries: "read the rows of a list in one query, not one by one",
  slowest: "read fewer rows, or only the columns you show",
  html: "show a page of the rows at a time",
  js: "load a large part only when it is needed, or keep it on the server",
};

type Found = Pick<Measured, "steps" | "queries" | "slowest" | "scans" | "log"> & { html?: number; js?: number };

export function expectWithin(name: string, found: Found, { scans = [], ...limits }: Partial<PageLimits>) {
  const tooMuch = [
    ...(Object.keys(limits) as (keyof typeof limits)[])
      .filter((key) => (found[key] ?? 0) > limits[key]!)
      .map((key) => `${key}: ${Math.round(found[key]!)}, at most ${limits[key]}. Usually: ${ADVICE[key]}.`),
    ...found.scans
      .filter((table) => !scans.includes(table))
      .map((table) => `It reads the whole table ${table}. Usually: add an @@index for what the query looks for in prisma/schema.prisma.`),
  ];
  expect(tooMuch, `${name} is too slow, see docs/ai/speed.md\n${tooMuch.join("\n")}\nDatabase:\n${found.log.join("\n")}\n`).toEqual([]);
}
