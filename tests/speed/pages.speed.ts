/**
 * Opens every page and every list of the API in the production build, with a full
 * database. Finds them in `src/app`, so a new one is measured by itself.
 */
import { globSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startApp } from "./app";
import { measureBest } from "./database-watch";
import { API, API_EXCEPTIONS, expectWithin, PAGE, PAGE_EXCEPTIONS } from "./limits";
import { makeReport } from "./report";

/** A row of fill.sql for each address with a part that differs. */
const EXAMPLES: Record<string, string> = {
  "/dashboard/platform/errors/[id]": "/dashboard/platform/errors/e1",
  // samples:start
  "/dashboard/samples/projects/[id]": "/dashboard/samples/projects/p5",
  "/survey/[tenant]": "/survey/t0",
  // samples:end
};

const toRoute = (file: string) => file.replaceAll("\\", "/").replace(/^src\/app/, "").replace(/\/(page\.tsx|route\.ts)$/, "") || "/";
const pages = globSync("src/app/**/page.tsx").map(toRoute).sort();
// samples:start
// The sample dashboard stands in front of the real one.
pages.push("/dashboard?view=real");
// samples:end
const lists = globSync("src/app/api/**/route.ts")
  .filter((file) => {
    const source = readFileSync(file, "utf8");
    // A live stream never ends, so there is nothing to time.
    return /export (const|async function) GET\b/.test(source) && !source.includes("liveStream(");
  })
  .map(toRoute)
  // Not a list: it runs a timed job for the scheduler of the host, which has the secret.
  .filter((route) => route !== "/api/cron/[job]")
  // Better Auth answers this one.
  .filter((route) => !route.startsWith("/api/auth/"))
  .sort();

let app: Awaited<ReturnType<typeof startApp>>;
beforeAll(async () => {
  app = await startApp();
});
afterAll(() => app?.stop());

function getExample(route: string): string {
  const example = EXAMPLES[route] ?? route;
  expect(example, "Add a row of this page to EXAMPLES in tests/speed/pages.speed.ts").not.toContain("[");
  return example;
}

const sizes = new Map<string, number>();
/** What the browser downloads for this page. Old browsers get one file more, marked with `noModule`. */
function getScriptSize(html: string): number {
  const files = new Set(html.replace(/<script[^>]*nomodule[^>]*>/gi, "").match(/static\/chunks\/[\w.~-]+\.js/g));
  return [...files].reduce((total, file) => {
    if (!sizes.has(file)) sizes.set(file, gzipSync(readFileSync(`.next/${file}`)).length / 1000);
    return total + sizes.get(file)!;
  }, 0);
}

describe("pages", () => {
  const report = makeReport(["page", "steps", "queries", "slowest ms", "html kB", "js kB", "reads whole table"]);

  it.each(pages)("%s", async (route) => {
    const path = getExample(route);
    let html = "";
    const found = await measureBest(app.watch, async () => {
      const answer = await app.open(path);
      expect(answer.status, `${path} does not open`).toBeLessThan(400);
      html = await answer.text();
    });
    const page = { ...found, html: html.length / 1000, js: getScriptSize(html) };
    report(route, page.steps, page.queries, page.slowest, page.html, page.js, page.scans.join(" "));
    expectWithin(route, page, { ...PAGE, ...PAGE_EXCEPTIONS[route.split("?")[0]] });
  });
});

describe("lists of the API", () => {
  const report = makeReport(["list", "steps", "queries", "slowest ms", "reads whole table"]);

  // Searching reads every row when it is not careful.
  it.each(lists.flatMap((route) => [route, `${route}?_search=person1`]))("%s", async (path) => {
    const found = await measureBest(app.watch, async () => {
      const answer = await app.open(getExample(path));
      expect(answer.status, `${path} does not answer`).toBe(200);
      await answer.text();
    });
    report(path, found.steps, found.queries, found.slowest, found.scans.join(" "));
    expectWithin(path, found, { ...API, ...API_EXCEPTIONS[path.split("?")[0]] });
  });
});
