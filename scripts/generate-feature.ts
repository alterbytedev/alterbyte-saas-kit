#!/usr/bin/env npx tsx
/**
 * Writes a feature that works: `npm run generate:feature invoice number:text amount:money dueDate:day? status:open|paid`.
 * A table of the tenant with a list, search, a form to add and edit, permissions, the activity log and tests.
 * docs/ai/features.md says what to do with it.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { makeFeature, root } from "./feature/make";

const list = (files: Record<string, string>) => Object.keys(files).map((path) => `  ${path}`).join("\n");

try {
  // Everything is made and checked before anything is written.
  const { slug, created, changed } = makeFeature(process.argv.slice(2));
  for (const [path, text] of Object.entries({ ...created, ...changed })) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  console.log(`Created:\n${list(created)}
Changed:\n${list(changed)}

Next:
  1. npx prisma format && npm run db:migrate -- --name add_${slug.replaceAll("-", "_")}
  2. npx prisma generate && npm run typecheck && npx vitest run tests/unit/${slug}.test.ts
  3. npm run generate:spec ${slug}, and name the table on its "Data" line. No spec yet? npm run check asks for it.
  4. Change only what the spec says differently, see "After the generator" in docs/ai/features.md.`);
} catch (error) {
  console.error(`Nothing was written. ${error instanceof Error ? error.message : error}

npm run generate:feature <one> <field:type>... [plural=people] [icon=Receipt]
  Types: text, long (several lines), whole (number), money, day, yesno, or choices such as "open|paid"
  A ? at the end makes a field optional. The first field is text: what people call it by.
  Example: npm run generate:feature invoice number:text customer:text amount:money "dueDate:day?" "status:open|paid" icon=Receipt`);
  process.exit(1);
}
