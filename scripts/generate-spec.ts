#!/usr/bin/env npx tsx
/**
 * Copy the feature spec template into docs/specs/<slug>/SPEC.md.
 * Specs assume a single-app deployment (no tenant/org tables in the boilerplate) unless the feature adds them.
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
const templatePath = join(root, "docs", "specs", "_template", "SPEC.md");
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

let body = readFileSync(templatePath, "utf-8");
body = body.replace(/\{\{TITLE\}\}/g, title);
body = body.replace(/\{\{SLUG\}\}/g, slug);
body = body.replace(/\{\{DATE\}\}/g, date);

ensureDir(outDir);
writeFileSync(outPath, body, "utf-8");
console.log(`✓ Created ${outPath}`);
console.log(`  Edit the spec, set status to ready when aligned, then implement.`);

function ensureDir(path: string) {
  if (!existsSync(path)) mkdirSync(path, { recursive: true });
}
