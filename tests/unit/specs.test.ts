import { globSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readField, readNames } from "../../scripts/feature/fields";

/**
 * What a test can see of "spec first", see docs/ai/features.md. It runs with `npm run check`, so it holds
 * also when a person or an AI agent did not read the rules. Do not add to the two lists to get past it.
 */
const TABLES_BEFORE_THE_RULE = new Set(
  "User Session Account Verification RoleAccess SiteConfig RateLimit WebhookMessage ErrorIssue ErrorEvent Tenant TenantMember ActivityLog Notification BackgroundTask TenantInvite Project SurveyResponse TwoFactor Passkey Payment".split(" ")
);
const SPECS_BEFORE_THE_RULE = new Set(
  "activity-log background-tasks notifications other-systems projects-feature single-sign-on single-tenant tenants text-editor".split(" ")
);

const specs = globSync("docs/specs/*/SPEC.md")
  .map((path) => path.replaceAll("\\", "/"))
  .map((path) => ({ slug: path.split("/")[2], text: readFileSync(path, "utf8") }))
  .filter(({ slug }) => slug !== "_template");

const line = (text: string, label: string) => new RegExp(`^- \\*\\*${label}:\\*\\*(.*)$`, "m").exec(text)?.[1].trim() ?? "";

/** Tables of the schema that no spec names, in backticks, on its "Data" line. */
function tablesWithoutSpec(tables: string[], texts: string[]) {
  const data = texts.map((text) => line(text, "Data")).join("\n");
  return tables.filter((table) => !TABLES_BEFORE_THE_RULE.has(table) && !data.includes(`\`${table}\``));
}

/** The "Start" line: a `generate:feature` command that would work, or why it is made by hand. */
function startProblem(start: string) {
  if (/^by hand, because \S/i.test(start)) return "";
  const command = /^`npm run generate:feature ([^`]+)`/.exec(start)?.[1];
  if (!command) return 'Start: write `npm run generate:feature ...` between backticks, or "by hand, because ..."';
  const words = (command.match(/"[^"]*"|\S+/g) ?? []).map((word) => word.replaceAll('"', ""));
  const option = (name: string) => words.find((word) => word.startsWith(`${name}=`))?.split("=")[1];
  const [slug, ...fields] = words.filter((word) => !/^\w+=/.test(word));
  try {
    readNames(slug ?? "", option("plural"), option("icon"));
    if (fields.map(readField)[0]?.type !== "text") return "Start: the first field is text";
  } catch (error) {
    return `Start: ${error instanceof Error ? error.message : error}`;
  }
  return "";
}

function problems(text: string) {
  return [
    ...(text.includes("<!--") ? ["Fill in every part, and take the comments out"] : []),
    ...(/^\| AC-\d+ \|/m.test(text) ? [] : ["Add at least one AC- row: how can someone tell that it works?"]),
    startProblem(line(text, "Start")),
  ].filter(Boolean);
}

describe("specs", () => {
  it("every new table has a spec", () => {
    const tables = [...readFileSync("prisma/schema.prisma", "utf8").matchAll(/^model (\w+)/gm)].map(([, name]) => name);
    expect(
      tablesWithoutSpec(tables, specs.map(({ text }) => text)),
      'A new table needs a spec: run `npm run generate:spec <slug>`, fill it in, and name the table between backticks on its "Data" line'
    ).toEqual([]);
  });

  it("every new spec is complete", () => {
    const incomplete = specs
      .filter(({ slug }) => !SPECS_BEFORE_THE_RULE.has(slug))
      .flatMap(({ slug, text }) => problems(text).map((problem) => `docs/specs/${slug}/SPEC.md: ${problem}`));
    expect(incomplete).toEqual([]);
  });

  const filled = [
    "- **Data:** new model `Invoice`",
    '- **Start:** `npm run generate:feature invoice number:text amount:money "status:open|paid" icon=Receipt`',
    "| AC-1 | An operator adds an invoice |",
  ].join("\n");

  it("sees what is missing", () => {
    expect(problems(filled)).toEqual([]);
    expect(problems(filled.replace(/`npm run.*`/, "by hand, because it is a form in steps"))).toEqual([]);
    expect(problems(readFileSync("docs/specs/_template/SPEC.md", "utf8"))).toHaveLength(2);
    expect(problems(filled.replace("amount:money", "amount:euro"))).toEqual([expect.stringContaining("not a type")]);
    expect(problems(filled.replace("number:text ", ""))).toEqual(["Start: the first field is text"]);
    expect(tablesWithoutSpec(["User", "Invoice"], [filled])).toEqual([]);
    expect(tablesWithoutSpec(["InvoiceLine"], [filled])).toEqual(["InvoiceLine"]);
  });
});
