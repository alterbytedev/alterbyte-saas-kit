import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { withRuleTable } from "../../scripts/sync-docs.mjs";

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
    const isHidden = entry.name.startsWith(".") && ![".agents", ".cursor", ".github"].includes(entry.name);
    return isHidden || skipped.has(entry.name) ? [] : findFiles(path);
  });
}

const files = findFiles();
const documents = files.filter((path) => path.endsWith(".md"));

describe("documentation", () => {
  it("has an up-to-date table of AI rule files in AGENTS.md", () => {
    const entry = read("AGENTS.md");
    expect(entry, "Run: npm run docs:sync").toBe(withRuleTable(entry));
  });

  it("keeps files for AI short", () => {
    const limits = [["AGENTS.md", 100], ...inFolder("docs/ai").map((name) => [`docs/ai/${name}`, 200])] as const;
    const tooLong = limits.filter(([path, limit]) => read(String(path)).split("\n").length > Number(limit));
    expect(tooLong, "Move one topic to its own file, see docs/ai/documentation.md").toEqual([]);
  });

  it("says when to use every shared component", () => {
    const guide = read("docs/ai/components.md");
    // Parts that other components use; nobody picks them for a screen.
    const internal = ["calendar", "data-table-toolbar", "drag-handle", "github-icon", "loading-bar", "pagination", "pdf-viewer", "popup-container", "use-form-control", "viewer-bar"];
    const missing = readdirSync(join(root, "src/components/ui"))
      .filter((name) => /\.tsx?$/.test(name) && name !== "index.ts")
      .filter((name) => !internal.includes(name.replace(/\.tsx?$/, "")))
      .filter((name) => {
        const source = read(`src/components/ui/${name}`);
        const names = [
          ...[...source.matchAll(/export function ([A-Z]\w+)/g)].map((match) => match[1]),
          ...[...source.matchAll(/export \{([^}]*)\}/g)].flatMap((match) => match[1].match(/\b[A-Z]\w+/g) ?? []),
        ];
        return !names.some((component) => new RegExp(`\\b${component}\\b`).test(guide));
      });
    expect(missing, "Add a row to the first table in docs/ai/components.md").toEqual([]);
  });

  it("tells agents about every shared helper and hook", () => {
    // Nobody picks these for new code. The reason stands behind each group.
    const internal = [
      // Inside one component, which is in components.md.
      "button-variants", "qr", "use-drag-sort", "use-file", "use-table-view",
      // Only for the error log, the build or the database connection.
      "capture-request-error", "database-url", "error-report", "source-map-pack", "stack-trace",
      // A hook of one screen that is there already.
      "use-sign-out",
      // Not used yet, see "Add Google sign-in" in the developer guide.
      "auth-client",
    ];
    const guides = ["AGENTS.md", ...inFolder("docs/ai").map((name) => `docs/ai/${name}`)].map(read).join("\n");
    const known = (word: string) => new RegExp(`(?<![\\w-])${word}(?![\\w-])`).test(guides);
    const missing = ["src/lib", "src/lib/server", "src/hooks"]
      .flatMap((folder) => readdirSync(join(root, folder)).map((name) => `${folder}/${name}`))
      // Server actions belong to one feature, and features.md says where they are.
      .filter((path) => /\.ts$/.test(path) && !path.endsWith("/index.ts") && !path.endsWith("-actions.ts"))
      .filter((path) => {
        const name = path.split("/").pop()!;
        if (internal.includes(name.replace(".ts", ""))) return false;
        const exported = [...read(path).matchAll(/^export (?:async )?(?:function|const|class) (\w+)/gm)].map((match) => match[1]);
        return ![name.replace(".", "\\."), ...exported].some(known);
      });
    expect(missing, "Say in the matching file of docs/ai when to use it, or add it to `internal` with a reason").toEqual([]);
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
      /^(AGENTS|CLAUDE|README|CONTRIBUTING)\.md$|^docs\/README\.md$|^docs\/(ai|guide|history)\/[^/]+\.md$|^docs\/specs\/(README|[^/]+\/(SPEC|TASKS))\.md$|^\.agents\/skills\/[^/]+\/SKILL\.md$|^\.github\/(pull_request_template|ISSUE_TEMPLATE\/[^/]+)\.md$/i;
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
    const current = documents.filter((path) => /^(AGENTS|README|CONTRIBUTING|\.agents)|^docs\/(ai|guide|README)/.test(path));
    const wrong = current.flatMap((path) => {
      const text = read(path);
      const commands = [...text.matchAll(/npm run ([\w:]+)/g)]
        .map((match) => match[1])
        .filter((name) => !scripts.includes(name));
      // Paths in prose only: code blocks show files the reader will create.
      const paths = [...text.replace(/```[\s\S]*?```/g, "").matchAll(/`((?:src|tests|prisma|docs|scripts|services)\/[\w./@[\]-]+)`/g)]
        .map((match) => match[1])
        .filter((name) => !existsSync(join(root, name)) && !/project|reports|x\.test/.test(name));
      return [...commands, ...paths].map((name) => `${path}: ${name}`);
    });
    expect(wrong).toEqual([]);
  });

  it("has scripts that Bash can read", () => {
    for (const name of ["check.sh", "install-dev.sh", "install-production.sh"]) {
      expect(() => execFileSync("bash", ["-n", join(root, "scripts", name)], { stdio: "pipe" }), name).not.toThrow();
    }
  });

  it("documents every npm script", () => {
    const scripts = Object.keys(JSON.parse(read("package.json")).scripts);
    const text = documents
      .filter((path) => /^(AGENTS|README|CONTRIBUTING)|^docs\/(ai|guide|README)/.test(path))
      .map(read)
      .join("\n");
    // Run by npm itself, nobody types it.
    const silent = ["postinstall"];
    const missing = scripts.filter((name) => !silent.includes(name) && !text.includes(`npm run ${name}`));
    expect(missing, "Add the script to the table in docs/guide/getting-started.md").toEqual([]);
  });

  it("lists every long test in the README, so people know what runs only when they ask", () => {
    const section = read("README.md").split("\n## Tests\n")[1].split("\n## ")[0];
    const browser = readdirSync(join(root, "tests/e2e"))
      .filter((name) => name.endsWith(".spec.ts"))
      .map((name) => `npx playwright test ${name.replace(".spec.ts", "")}\``);
    const scripts = Object.keys(JSON.parse(read("package.json")).scripts)
      // Python takes a second and is part of the check.
      .filter((name) => /^(test:|speed|check)/.test(name) && name !== "test:automation")
      .map((name) => `npm run ${name}\``);
    const missing = [...browser, ...scripts].filter((command) => !section.includes(command));
    expect(missing, "Add a row to Tests in README.md, see docs/ai/quality.md").toEqual([]);
  });

  it("lists every setting from env.ts in .env.example and in a guide", () => {
    const names = [...read("src/config/env.ts").matchAll(/^ {2}([A-Z][A-Z0-9_]+):/gm)].map((match) => match[1]);
    const example = read(".env.example");
    const guides = ["README.md", ...documents.filter((path) => path.startsWith("docs/guide/"))].map(read).join("\n");
    // Set by Node and by Vercel, not by us.
    const set = names.filter((name) => name !== "NODE_ENV" && !name.startsWith("VERCEL_"));
    const unset = set.filter((name) => !example.includes(name));
    const unexplained = set.filter((name) => !guides.includes(name));
    expect({ unset, unexplained }, "Add the setting to .env.example and docs/guide/getting-started.md").toEqual({
      unset: [],
      unexplained: [],
    });
  });

  it("keeps every service in the lint list that blocks client imports", () => {
    const lint = read("eslint.config.mjs");
    const missing = readdirSync(join(root, "src/lib/server/services"))
      .filter((name) => /\.tsx?$/.test(name) && !name.endsWith(".test.ts"))
      .map((name) => `@/lib/server/services/${name.replace(/\.tsx?$/, "")}`)
      .filter((path) => !lint.includes(`"${path}"`));
    expect(missing, "Add it to forbiddenServerOnlyImports in eslint.config.mjs").toEqual([]);
  });

  it("lists every skill, with a description and a copy for Claude", () => {
    const skills = readdirSync(join(root, ".agents/skills"));
    const problems = skills.flatMap((name) => {
      const path = `.agents/skills/${name}/SKILL.md`;
      const text = read(path);
      const copy = `.claude/skills/${name}/SKILL.md`;
      return [
        // An agent only sees these lines when it chooses.
        !new RegExp(`^---\\nname: ${name}\\ndescription: .{100,1024}\\n---\\n`).test(text) && `${path} must start with its name and a description of 100 to 1024 letters`,
        text.split("\n").length > 120 && `${path} is longer than 120 lines`,
        !read("AGENTS.md").includes(`(./${path})`) && `AGENTS.md does not link ${name}`,
        !read("README.md").includes(`\`${name}\``) && `README.md does not name ${name}`,
        !read("docs/guide/ai-agents.md").includes(`\`${name}\``) && `docs/guide/ai-agents.md does not name ${name}`,
        (!existsSync(join(root, copy)) || read(copy) !== text) && `${copy} is not the same: npm run docs:sync`,
      ].filter(Boolean);
    });
    const stray = readdirSync(join(root, ".claude/skills")).filter((name) => !skills.includes(name));
    expect([...problems, ...stray.map((name) => `.claude/skills/${name} has no original in .agents/skills`)], "See docs/ai/documentation.md").toEqual([]);
  });

  it("links only to headings that exist", () => {
    const toAnchor = (heading: string) => heading.toLowerCase().replace(/[^\w\s-]/g, "").trim().replace(/\s/g, "-");
    const broken = documents
      .filter((path) => !path.startsWith("docs/history/"))
      .flatMap((path) =>
        [...read(path).matchAll(/\]\((\.[^)#\s]*\.md)?#([^)\s]+)\)/g)]
          .filter(([, file, anchor]) => {
            const target = file ? join(dirname(path), file) : path;
            if (!existsSync(join(root, target))) return false;
            return ![...read(target).matchAll(/^#+ (.+)$/gm)].some(([, heading]) => toAnchor(heading) === anchor);
          })
          .map(([, file = "", anchor]) => `${path} -> ${file}#${anchor}`)
      );
    expect(broken).toEqual([]);
  });

  it("gives every spec a known status", () => {
    const bad = documents
      .filter((path) => /^docs\/specs\/[^/]+\/SPEC\.md$/.test(path))
      .filter((path) => !/^status: (draft|ready|implementing|done)$/m.test(read(path)));
    expect(bad, "Set status to draft, ready, implementing or done").toEqual([]);
  });
});
