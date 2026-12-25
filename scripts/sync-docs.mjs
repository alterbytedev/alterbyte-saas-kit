/**
 * Writes the table of AI rule files in AGENTS.md, and copies the skills for Claude: `npm run docs:sync`.
 *
 * Every file in docs/ai says in its first lines when to read it. The table is
 * made from those lines, so a new rule file never needs a link by hand.
 *
 * Codex and Cursor read skills in .agents/skills, Claude only in .claude/skills. It is a copy
 * and not a link, because Git on Windows turns a link into a small text file.
 */
import { cpSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const block = /(<!-- rules:start[^\n]*-->\n)[\s\S]*?(<!-- rules:end -->)/;

/** The text of AGENTS.md with an up-to-date table. Throws when something is missing. */
export function withRuleTable(entry) {
  const rows = readdirSync(join(root, "docs/ai"))
    .filter((name) => name.endsWith(".md"))
    .sort()
    .map((name) => {
      const readWhen = readFileSync(join(root, "docs/ai", name), "utf8").match(
        /^---\nread_when: (.+)\n---\n/
      )?.[1];
      if (!readWhen) {
        throw new Error(`docs/ai/${name} must start with three lines: ---, read_when: <task>, ---`);
      }
      return `| ${readWhen} | [docs/ai/${name}](./docs/ai/${name}) |`;
    });
  if (!block.test(entry)) throw new Error("AGENTS.md has lost its rules:start and rules:end marks");
  const table = ["| Task | Read first |", "| --- | --- |", ...rows].join("\n");
  return entry.replace(block, (_, start, end) => `${start}${table}\n${end}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const path = join(root, "AGENTS.md");
  const before = readFileSync(path, "utf8");
  const after = withRuleTable(before);
  if (after !== before) writeFileSync(path, after);
  cpSync(join(root, ".agents/skills"), join(root, ".claude/skills"), { recursive: true });
  console.log(after === before ? "AGENTS.md is up to date, skills copied." : "Updated the table in AGENTS.md, skills copied.");
}
