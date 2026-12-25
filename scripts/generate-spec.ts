#!/usr/bin/env npx tsx
/**
 * Copies the templates of a spec and its tasks into docs/specs/<slug>.
 *
 * Usage: npm run generate:spec <kebab-slug>
 * Example: npm run generate:spec billing-credits
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const slug = process.argv[2];

if (!slug || !/^[a-z][a-z0-9-]*$/.test(slug)) {
  console.error("Usage: npm run generate:spec <kebab-slug>");
  console.error("Example: npm run generate:spec billing-credits");
  console.error("Slug must be lowercase, alphanumeric with optional hyphens.");
  process.exit(1);
}

const root = join(__dirname, "..");
const templates = join(root, "docs", "specs", "_template");
const outDir = join(root, "docs", "specs", slug);
const outPath = join(outDir, "SPEC.md");

if (existsSync(outPath)) {
  console.error(`Spec already exists: ${outPath}`);
  process.exit(1);
}

const title = slug
  .split("-")
  .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
  .join(" ");

const date = new Date().toISOString().slice(0, 10);

ensureDir(outDir);
for (const name of ["SPEC.md", "TASKS.md"]) {
  const body = readFileSync(join(templates, name), "utf-8")
    .replaceAll("{{TITLE}}", title)
    .replaceAll("{{SLUG}}", slug)
    .replaceAll("{{DATE}}", date);
  writeFileSync(join(outDir, name), body, "utf-8");
  console.log(`✓ Created docs/specs/${slug}/${name}`);
}
console.log("  Fill in the spec and set its status to ready when it is agreed. Then split it into tasks.");

function ensureDir(path: string) {
  if (!existsSync(path)) mkdirSync(path, { recursive: true });
}
