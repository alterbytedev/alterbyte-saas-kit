import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "../..");
const read = (path: string) => readFileSync(join(root, path), "utf8");
const inFolder = (folder: string) =>
  readdirSync(join(root, folder)).filter((name) => name.endsWith(".md"));

/** Folders with files other tools wrote, not our documents. */
const skipped = new Set(["node_modules", "generated", "coverage", "test-results", "playwright-report"]);

function findFiles(folder = root): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (!entry.isDirectory()) return [relative(root, path)];
    const isHidden = entry.name.startsWith(".") && ![".cursor", ".github"].includes(entry.name);
    return isHidden || skipped.has(entry.name) ? [] : findFiles(path);
  });
}

const files = findFiles();
const documents = files.filter((path) => path.endsWith(".md"));

describe("documentation", () => {
  it("lists every AI rule file in AGENTS.md", () => {
    const entry = read("AGENTS.md");
    const missing = inFolder("docs/ai").filter((name) => !entry.includes(`(./docs/ai/${name})`));
    expect(missing, "Add a row to the table in AGENTS.md").toEqual([]);
  });

  it("lists every guide and report in docs/README.md", () => {
    const index = read("docs/README.md");
    const missing = ["guide", "history"].flatMap((folder) =>
      inFolder(`docs/${folder}`)
        .map((name) => `./${folder}/${name}`)
        .filter((path) => !index.includes(`(${path})`))
    );
    expect(missing, "Add a link in docs/README.md").toEqual([]);
  });

  it("keeps documents and rules in their places", () => {
    const allowed =
      /^(AGENTS|CLAUDE|README|CONTRIBUTING)\.md$|^docs\/README\.md$|^docs\/(ai|guide|history)\/[^/]+\.md$|^docs\/specs\/(README|[^/]+\/SPEC)\.md$|^\.github\/(pull_request_template|ISSUE_TEMPLATE\/[^/]+)\.md$/i;
    const otherRules = /(^|\/)(\.cursorrules|\.windsurfrules|\.clinerules)$|^\.cursor\/rules\//;
    const misplaced = files.filter(
      (path) => (path.endsWith(".md") && !allowed.test(path)) || otherRules.test(path)
    );
    expect(misplaced, "See docs/ai/documentation.md for the right place").toEqual([]);
  });

  it("keeps CLAUDE.md as an import of AGENTS.md", () => {
    expect(read("CLAUDE.md").trim()).toBe("@AGENTS.md");
  });

  it("has no broken links between files", () => {
    const broken = documents
      .filter((path) => !path.startsWith("docs/history/"))
      .flatMap((path) =>
        [...read(path).matchAll(/\]\((\.[^)#\s]*)(?:#[^)]*)?\)/g)]
          .map((match) => match[1])
          .filter((link) => !existsSync(join(root, dirname(path), link)))
          .map((link) => `${path} -> ${link}`)
      );
    expect(broken).toEqual([]);
  });

  it("names only files and commands that exist", () => {
    const scripts = Object.keys(JSON.parse(read("package.json")).scripts);
    const current = documents.filter((path) => /^(AGENTS|README|CONTRIBUTING)|^docs\/(ai|guide|README)/.test(path));
    const wrong = current.flatMap((path) => {
      const text = read(path);
      const commands = [...text.matchAll(/npm run ([\w:]+)/g)]
        .map((match) => match[1])
        .filter((name) => !scripts.includes(name));
      // Paths in prose only: code blocks show files the reader will create.
      const paths = [...text.replace(/```[\s\S]*?```/g, "").matchAll(/`((?:src|tests|prisma|docs|scripts)\/[\w./@[\]-]+)`/g)]
        .map((match) => match[1])
        .filter((name) => !existsSync(join(root, name)) && !/project|reports|x\.test/.test(name));
      return [...commands, ...paths].map((name) => `${path}: ${name}`);
    });
    expect(wrong).toEqual([]);
  });
});
