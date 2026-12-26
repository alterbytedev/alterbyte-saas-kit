import { globSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * The part of "easy to maintain" that a test can see, see docs/ai/maintainability.md.
 * Every message says what to do instead. Do not raise a limit or add an exception
 * to get past one: fix the code, or ask.
 */
const files = globSync("src/**/*.{ts,tsx}")
  .map((path) => path.replaceAll("\\", "/"))
  .filter((path) => !path.startsWith("src/generated/"))
  .map((path) => ({ path, source: readFileSync(path, "utf8") }));

const under = (...folders: string[]) => files.filter(({ path }) => folders.some((folder) => path.startsWith(folder)));

/** Lines that match, as `file:line`. */
const find = (inFiles: typeof files, pattern: RegExp) =>
  inFiles.flatMap(({ path, source }) =>
    source.split("\n").flatMap((line, index) => (pattern.test(line) ? [`${path}:${index + 1}  ${line.trim().slice(0, 100)}`] : []))
  );

describe("one way to say it", () => {
  /** A word that was replaced, or means the same as another, and the one to use. */
  const words: [RegExp, string][] = [
    [/workspace/i, "tenant"],
    [/(?<!autoComplete=")organi[sz]ation/i, "tenant"],
  ];

  /** Specs stay as a record of what was decided then. */
  const documents = globSync(["README.md", "AGENTS.md", "docs/*.md", "docs/{ai,guide}/*.md", "prisma/schema.prisma"]).map((path) => ({
    path,
    source: readFileSync(path, "utf8"),
  }));

  it.each(words)("%s is not used", (word, instead) => {
    expect(find([...files, ...documents], word), `Use "${instead}": two words for one thing make code hard to search`).toEqual([]);
  });
});

describe("one place for each rule", () => {
  it("roles are only compared in src/lib/rbac", () => {
    const outside = files.filter(({ path }) => !path.startsWith("src/lib/rbac/"));
    expect(
      find(outside, /\b(role|rank)\)?\s*[!=]==?\s*["'](admin|operator|viewer)["']/i),
      "Ask for a permission, or use a function of @/lib/rbac such as isTenantAdmin"
    ).toEqual([]);
  });

  it("what roles can do is only read by role.service.ts", () => {
    expect(
      find(files.filter(({ path }) => !path.endsWith("/role.service.ts")), /\.roleAccess\b/),
      "Use getPermissions(user) from src/lib/server/permissions.ts"
    ).toEqual([]);
  });

  it("the database is only used on the server, and not in pages, actions or routes", () => {
    const thin = files.filter(
      ({ path }) => /-actions?\.ts$|\/actions\.ts$|\/(page|layout|route)\.tsx?$/.test(path) || path.startsWith("src/components/")
    );
    expect(find(thin, /\bprisma\.\w|from ["'].*\/prisma["']/), "Move the query to a service in src/lib/server/services").toEqual([]);
  });

  it("settings are only read in src/config/env.ts", () => {
    const allowed = [
      "src/config/env.ts",
      // Set by Next.js, and read before anything else is loaded.
      "src/instrumentation.ts",
      "src/instrumentation-client.ts",
      // The build replaces NODE_ENV, so the code that reads source files is left out of production.
      "src/lib/server/stack-trace.ts",
      // Only for Playwright, and ignored in production.
      "src/lib/server/rate-limit.ts",
    ];
    expect(find(files.filter(({ path }) => !allowed.includes(path)), /process\.env\b/), "Use env from @/config/env").toEqual([]);
  });
});

describe("lists stay short", () => {
  it("every query for a list has a largest number, or says why it needs all", () => {
    const unlimited = under("src/lib/server/", "src/app/").flatMap(({ path, source }) =>
      [...source.matchAll(/\.findMany\(/g)].flatMap(({ index }) => {
        // The arguments: up to the bracket that closes the first one.
        let depth = 0;
        let end = index + ".findMany".length;
        do depth += { "(": 1, ")": -1 }[source[end++]] ?? 0;
        while (depth > 0 && end < source.length);
        const line = source.slice(0, index).split("\n").length;
        const above = source.split("\n").slice(Math.max(0, line - 3), line).join("\n");
        return /\btake\b/.test(source.slice(index, end)) || /\/\/ All: /.test(above) ? [] : [`${path}:${line}`];
      })
    );
    expect(unlimited, "Add `take`, or a line above it that says why: `// All: …`. See docs/ai/speed.md").toEqual([]);
  });
});

describe("parts that stay apart", () => {
  const shared = under("src/lib/", "src/hooks/", "src/components/");

  it("shared code does not import from pages", () => {
    expect(find(shared, /from ["']@\/app\//), "Move what is shared to src/lib or src/components").toEqual([]);
  });

  it("src/lib does not import from components", () => {
    expect(find(under("src/lib/"), /from ["']@\/components\//), "src/lib is below the components").toEqual([]);
  });

  it("generic components know nothing of this app", () => {
    expect(
      find(under("src/components/ui/"), /from ["']@\/(lib\/(server|rbac)|config|components\/(dashboard|layout|home|auth))/),
      "Pass it as a prop, or move the component to src/components/dashboard"
    ).toEqual([]);
  });
});

describe("no clutter", () => {
  it("files stay small enough to read", () => {
    const large = files.map(({ path, source }) => ({ path, lines: source.split("\n").length })).filter(({ lines }) => lines > 350);
    expect(large, "Split it by what each part is about").toEqual([]);
  });

  it("nothing in src/lib is exported and never used", () => {
    const all = [
      ...files,
      ...globSync(["tests/**/*.{ts,tsx}", "scripts/**/*.{ts,mjs}", "prisma/seed.ts"]).map((path) => ({ path, source: readFileSync(path, "utf8") })),
    ];
    /** Offered for the next feature, and described in docs. */
    const offered = ["putObject", "deleteObject", "defineTask", "defineEvent", "callSystem", "currentLocale", "listPayments", "useLiveUpdates"];
    const unused = under("src/lib/", "src/hooks/").flatMap(({ path, source }) =>
      [...source.matchAll(/^export (?:async )?(?:function|const|class|type|interface) (\w+)/gm)]
        .map((match) => match[1])
        .filter((name) => !offered.includes(name))
        // Used in its own file is enough for a type: other code may get it from there.
        .filter((name) => !all.some((file) => new RegExp(`\\b${name}\\b`).test(file.path === path ? file.source.replace(new RegExp(`\\b${name}\\b`), "") : file.source)))
        .map((name) => `${path}: ${name}`)
    );
    expect(unused, "Delete it. Git remembers").toEqual([]);
  });

  it("no rule of the checks is turned off", () => {
    // The one place that wraps next/link.
    const allowed = ["src/components/ui/link.tsx"];
    expect(
      find(files.filter(({ path }) => !allowed.includes(path)), /eslint-disable|@ts-(ignore|expect-error|nocheck)/),
      "Fix the cause"
    ).toEqual([]);
  });

  it("nothing is left to do later without anyone knowing", () => {
    expect(find(files, /\b(TODO|FIXME|HACK|XXX)\b/), "Finish it, or tell the user what is missing").toEqual([]);
  });
});
