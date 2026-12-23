import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { projectsSample, protectedSample, sampleComponents, samplePages } from "@/app/dashboard/samples/nav";

const root = join(__dirname, "../..");
const read = (path: string) => readFileSync(join(root, path), "utf8");
const folder = "src/app/dashboard/samples";

// Goes with the samples: `npm run samples:remove` deletes this file too.
it("tells agents about every sample folder", () => {
  const guide = read("docs/ai/components.md");
  const missing = readdirSync(join(root, folder), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !guide.includes(`| \`${entry.name}\` |`))
    .map(({ name }) => name);
  expect(missing, "Add a row to the Samples table in docs/ai/components.md").toEqual([]);
});

it("tells people about every sample in the menu", () => {
  const guide = read("docs/guide/samples.md").toLowerCase();
  const missing = [...sampleComponents, ...samplePages, projectsSample, protectedSample]
    .map(({ label }) => label)
    .filter((label) => !guide.includes(`**${label.toLowerCase()}**`));
  expect(missing, "Add the label of the menu to the table in docs/guide/samples.md, in bold").toEqual([]);
});
