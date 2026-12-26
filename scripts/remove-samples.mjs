/**
 * Removes the sample pages from the app: `npm run samples:remove`.
 *
 * Deletes the sample folder, every block between `samples:start` and
 * `samples:end`, the npm script and this file. Reusable components stay.
 * Nothing is committed, so `git diff` shows exactly what changed.
 */
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const marked = [
  "prisma/schema.prisma",
  "src/app/dashboard/page.tsx",
  "src/config/background-tasks.ts",
  "src/config/home-features.ts",
  "src/config/nav.ts",
  "src/config/webhooks.ts",
  "AGENTS.md",
  "README.md",
  "docs/README.md",
  "docs/guide/background-tasks.md",
  "docs/ai/components.md",
  "docs/ai/public-pages.md",
  "docs/guide/developer-guide.md",
  "src/lib/server/rate-limit.ts",
  "src/config/api-docs.ts",
  "src/lib/i18n/messages.ts",
  "tests/unit/i18n.test.ts",
  "tests/unit/openapi.test.ts",
  "docs/guide/payments.md",
  "docs/guide/other-systems.md",
  "tests/e2e/pages.spec.ts",
  "tests/speed/fill.sql",
  "tests/speed/functions.speed.ts",
  "tests/speed/limits.ts",
  "tests/speed/pages.speed.ts",
  "tests/speed/response.speed.ts",
];
// The marker lines go too, with one blank line before them if there is one.
const block = /(?:\n[ \t]*)?\n[^\n]*samples:start[\s\S]*?samples:end[^\n]*(?=\n|$)/g;

const cleaned = marked
  .map((file) => ({ file, path: join(root, file) }))
  .filter(({ path }) => existsSync(path))
  .map(({ file, path }) => {
    const before = readFileSync(path, "utf8");
    return { file, path, before, after: before.replace(block, "") };
  });

// Check every file before changing any, so a broken mark leaves the app as it was.
const broken = cleaned.filter(({ after }) => /samples:(start|end)/.test(after));
if (broken.length) {
  console.error(
    `Nothing was removed. A samples:start or samples:end mark has no partner in: ${broken.map(({ file }) => file).join(", ")}`
  );
  process.exit(1);
}

for (const { file, path, before, after } of cleaned) {
  if (after === before) continue;
  writeFileSync(path, after);
  console.log(`Cleaned ${file}`);
}

for (const path of [
  "src/app/dashboard/samples",
  "src/app/api/samples",
  "src/app/survey",
  "public/samples",
  "tests/unit/photos.test.ts",
  "tests/unit/samples-survey.test.ts",
  "tests/unit/samples-survey-export.test.ts",
  "docs/guide/samples.md",
  "docs/specs/projects-feature",
  "tests/unit/samples-projects.test.ts",
  "tests/unit/samples-docs.test.ts",
  "tests/e2e/editor.spec.ts",
  "tests/e2e/systems.spec.ts",
  "tests/e2e/tasks.spec.ts",
  ".next", // Build output still lists the old pages.
  "scripts/remove-samples.mjs",
]) {
  rmSync(join(root, path), { recursive: true, force: true });
  console.log(`Deleted ${path}`);
}

const packagePath = join(root, "package.json");
const pkg = JSON.parse(readFileSync(packagePath, "utf8"));
delete pkg.scripts["samples:remove"];
writeFileSync(packagePath, `${JSON.stringify(pkg, null, 2)}\n`);

console.log(`
Samples removed. Next:
  1. npm run db:migrate, which drops the Project table of the samples.
  2. npm run typecheck && npm test -- --run
  3. git diff, then commit.
What was changed for the samples on the Roles page can stay in the database. It
gives access to nothing, and goes the next time someone saves that page.`);
