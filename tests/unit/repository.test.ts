import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Keeps out what does not belong in the repository. Files that are not added yet count too, so
 * a folder that a new tool made is found before the commit. What to do: docs/ai/maintainability.md
 */
const git = (...words: string[]) => execFileSync("git", words, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 1e8 }).split("\n").filter(Boolean);

/** Everything in the root folder, with why it is there. Someone who opens it for the first time reads this list. */
const ROOT: Record<string, string> = {
  ".agents": "Skills for AI agents",
  ".claude": "Copy of the skills: Claude Code reads no other folder",
  ".env.example": "Every setting, without secrets",
  ".gitignore": "What stays out",
  ".nvmrc": "Version of Node.js, for nvm",
  "AGENTS.md": "Start for AI agents",
  "CLAUDE.md": "One line that sends Claude Code to AGENTS.md: it does not read that by itself",
  "CONTRIBUTING.md": "Shown by GitHub with a pull request",
  LICENSE: "MIT",
  "README.md": "Start for people",
  "components.json": "Settings of shadcn/ui",
  "docker-compose.yml": "PostgreSQL on your computer",
  ".dockerignore": "What the image build leaves out",
  "Dockerfile": "Image for a server, see deployment.md",
  "vercel.json": "Timed jobs on Vercel, which reads them only here",
  docs: "Documents",
  "eslint.config.mjs": "Code style",
  "next.config.ts": "Next.js",
  "package-lock.json": "Exact versions of packages",
  "package.json": "Packages and commands",
  "playwright.config.ts": "Browser tests",
  "postcss.config.mjs": "Tailwind CSS",
  prisma: "Database",
  "prisma.config.ts": "Prisma",
  public: "Files with an address of their own, such as a logo. Only when there are any",
  scripts: "Commands",
  services: "Programs next to the app, such as Python",
  src: "The app",
  tests: "Tests",
  "tsconfig.json": "TypeScript",
  "vitest.config.ts": "Unit and component tests",
  "vitest.speed.config.ts": "Tests of speed",
};

/** A copy without git, such as a download: nothing to check. */
const hasGit = existsSync(".git");

describe.runIf(hasGit)("the repository", () => {
  const files = git("ls-files", "--cached", "--others", "--exclude-standard").filter((path) => existsSync(path));

  it("has only files in the root folder that have a reason to be there", () => {
    const unknown = [...new Set(files.map((path) => path.split("/")[0]))].filter((name) => !(name in ROOT));
    expect(unknown, "Made by a tool, or only for you? Add it to .gitignore. Else move it to a folder, or ask, and add it to ROOT with the reason").toEqual([]);
  });

  it("has nothing that .gitignore wants to keep out", () => {
    expect(git("ls-files", "--cached", "--ignored", "--exclude-standard"), "git rm --cached <file>").toEqual([]);
  });

  it("has no build output, copies, archives, data or secrets", () => {
    const rubbish = [
      /(^|\/)(node_modules|dist|out|coverage|cache|\.cache|tmp|temp|logs?|backups?|uploads?|__pycache__|\.\w+_cache|\.turbo|\.next|\.open-next|\.wrangler|\.netlify)\//,
      /\.(log|bak|old|orig|rej|tmp|swp|dump|sqlite3?|db|zip|t?gz|tar|rar|7z|pem|key|p12|pfx|map|pyc)$/i,
      /(^|\/)\.env(?!\.example$)/,
      /( copy| \(\d+\)|[-_.](copy|backup|old))(\.\w+)?$/i,
    ];
    // Pages of the app may have such a name in their address.
    const found = files.filter((path) => !path.startsWith("src/app/") && rubbish.some((pattern) => pattern.test(path)));
    expect(found, "Delete it, or add it to .gitignore").toEqual([]);
  });

  it("has no large and no empty files", () => {
    const made = ["package-lock.json"];
    const odd = files.filter((path) => !made.includes(path) && (statSync(path).size > 300_000 || statSync(path).size === 0));
    expect(odd, "Large: make it smaller or store it elsewhere. Empty: delete it").toEqual([]);
  });

  it("keeps out what tools, tests and people make", () => {
    const made = [
      ".next/x", "node_modules/x", "coverage/x", "test-results/x", "playwright-report/x", "source-maps.json.gz", "next-env.d.ts", "src/generated/x",
      "services/new/.venv/x", "services/new/__pycache__/x", ".env", ".env.local", ".env.production", "server.pem", "debug.log", "backup.dump",
      ".vscode/x", ".idea/x", ".cursor/x", ".DS_Store", ".vercel/x", ".claude/settings.local.json",
    ];
    // Answers only with those that stay out.
    expect(git("check-ignore", "--no-index", ...made)).toEqual(made);
  });

  it("does not hide our own work", () => {
    const hidden = git("ls-files", "--others", "--ignored", "--exclude-standard", "--", "src", "tests", "docs", "scripts", "prisma", ".agents", ".claude/skills")
      .filter((path) => !path.startsWith("src/generated/") && !/(^|\/)(\.DS_Store|Thumbs\.db)$|\.swp$|~$/.test(path));
    expect(hidden, "A line of .gitignore is too wide: put / in front, or rename the file").toEqual([]);
  });

  it("has no file in src that nothing uses", () => {
    const code = files.filter((path) => /\.(tsx?|mts|mjs)$/.test(path));
    const used = new Set(
      code.flatMap((path) =>
        [...readFileSync(path, "utf8").matchAll(/["'`](@\/|\.{1,2}\/)([^"'`\n]+)["'`]/g)].flatMap(([, start, rest]) => {
          const target = start === "@/" ? `src/${rest}` : normalize(join(dirname(path), start + rest)).replaceAll("\\", "/");
          return ["", ".ts", ".tsx", "/index.ts", "/index.tsx"].map((end) => target + end);
        })
      )
    );
    /** Next.js finds these by their name. */
    const byName = /^src\/(middleware|instrumentation(-client)?)\.ts$|^src\/app\/(.*\/)?(page|layout|route|loading|error|global-error|not-found|template|default|icon|apple-icon|opengraph-image|sitemap|robots|manifest)\.tsx?$/;
    /** Offered for the next feature, also when the samples that show them are gone. See docs/ai/components.md. */
    const offered = /^src\/(components\/(ui\/|dashboard\/tasks\/TaskList|providers\/locale-switch)|hooks\/use-live-updates|lib\/server\/locale)/;
    const unused = code.filter((path) => path.startsWith("src/") && !byName.test(path) && !offered.test(path) && !used.has(path));
    expect(unused, "Delete it. Git remembers").toEqual([]);
  });

  it("has no package that nothing uses", () => {
    const { dependencies, devDependencies } = JSON.parse(readFileSync("package.json", "utf8")) as Record<string, Record<string, string>>;
    const text = files
      .filter((path) => /\.(tsx?|mts|mjs|css|sh|json)$/.test(path) && !/^package(-lock)?\.json$/.test(path))
      .map((path) => readFileSync(path, "utf8"))
      .join("\n");
    // Asked for by a package that we use, not by our code: Tiptap for its menus, `vitest --coverage`.
    // The last one is for a form in steps, which only the samples have.
    const needed = ["@floating-ui/dom", "@vitest/coverage-v8", "@hookform/resolvers"];
    const unused = Object.keys({ ...dependencies, ...devDependencies }).filter((name) => !name.startsWith("@types/") && !needed.includes(name) && !text.includes(name));
    expect(unused, "npm uninstall <package>").toEqual([]);
  });
});
