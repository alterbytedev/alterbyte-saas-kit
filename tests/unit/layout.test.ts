import { globSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Keeps every dashboard page tidy, also the next one, see docs/ai/page-patterns.md.
 * tests/e2e/layout.spec.ts measures the same in a browser. Do not add an exception
 * to get past a check: use `Page` as it is meant, or ask.
 */
const read = (path: string) => ({ path: path.replaceAll("\\", "/"), source: readFileSync(path, "utf8") });
const pages = globSync("src/app/dashboard/**/page.tsx").map(read);
const screens = [...globSync("src/app/dashboard/**/*.tsx"), ...globSync("src/components/dashboard/**/*.tsx")].map(read);

const find = (files: typeof screens, pattern: RegExp) =>
  files.flatMap(({ path, source }) =>
    source.split("\n").flatMap((line, index) => (pattern.test(line) ? [`${path}:${index + 1}  ${line.trim().slice(0, 100)}`] : []))
  );
const without = (...allowed: string[]) => screens.filter(({ path }) => !allowed.some((end) => path.endsWith(end)));

describe("every dashboard page", () => {
  it.each(pages)("$path starts with Page", ({ path, source }) => {
    // A page with buttons that change its header has Page in a client component next to it.
    const parts = [...source.matchAll(/from "(\.\/[\w-]+)"/g)].map((match) => join(dirname(path), `${match[1]}.tsx`));
    const usesPage = [source, ...parts.filter((part) => globSync(part).length > 0).map((part) => read(part).source)].some(
      (text) => /<Page[\s>]/.test(text)
    );
    expect(usesPage, 'Use <Page title="…"> from @/components/layout around the page').toBe(true);
  });

  it("gets its title from Page", () => {
    // This sample shows what a header looks like.
    const files = without("samples/headers/page.tsx");
    expect(find(files, /<PageHeader\b|<h1\b/), "Give Page a title, description, actions and backHref").toEqual([]);
  });

  it("gets its width from Page, and nothing in it is held narrower", () => {
    const files = without(
      // The room for all pages.
      "dashboard/layout.tsx",
      // Cut off a long text in a table cell.
      "platform/ErrorTable.tsx",
      // A screen of its own, without the menu.
      "samples/dialogs/DialogDemos.tsx",
      // Headers of a public website, inside a frame.
      "samples/headers/SiteHeaders.tsx",
      // A picture that gets blurry when it is larger.
      "samples/signing/SignAgreement.tsx"
    );
    expect(
      find(files, /\bmax-w-(\d?xs|sm|md|lg|\d?xl|screen|prose|\d{3}|\[)/),
      'Use width="regular", "full" or "narrow" on Page. Put short fields side by side instead of making a form narrow'
    ).toEqual([]);
  });

  it("does not set its own padding", () => {
    expect(find(pages, /<Page[^>]*className/), "The dashboard layout sets it").toEqual([]);
  });
});
