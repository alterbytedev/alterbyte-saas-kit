/** What `npm run generate:feature` writes: new files, and lines in files that are there. Writes nothing itself. */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readFields, readNames, type Field, type Names } from "./fields";
import * as screen from "./screen-files";
import * as server from "./server-files";
import * as tests from "./test-files";

export const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const read = (path: string) => readFileSync(join(root, path), "utf8");

const newFiles = (names: Names, fields: Field[]): Record<string, string> => ({
  [`src/lib/validation/${names.slug}.ts`]: server.validation(names, fields),
  [`src/lib/server/services/${names.slug}.service.ts`]: server.service(names, fields),
  [`src/lib/server/${names.slug}-actions.ts`]: server.actions(names),
  [`src/app/api/${names.slugs}/route.ts`]: server.route(names, fields),
  [`src/app/dashboard/${names.slugs}/page.tsx`]: screen.page(names),
  [`src/components/dashboard/${names.slugs}/${names.pascal}Table.tsx`]: screen.table(names, fields),
  [`src/components/dashboard/${names.slugs}/${names.pascal}Forms.tsx`]: screen.forms(names, fields),
  [`tests/unit/${names.slug}.test.ts`]: tests.unitTest(names, fields),
});

/** Puts `text` before the only place that matches. */
function insert(path: string, before: string, text: string, source = read(path)) {
  if (source.split(before).length !== 2) throw new Error(`Cannot find where to add it in ${path}: looked for ${JSON.stringify(before)}.`);
  return source.replace(before, () => text + before);
}

const menuItem = ({ slug, slugs, many, icon }: Names) => `      {
        href: "/dashboard/${slugs}",
        label: "${many.charAt(0).toUpperCase()}${many.slice(1)}",
        icon: ${icon},
        permission: "${slug}:read",
        from: "viewer",
        actions: { "${slug}:edit": { label: "Add, change and delete ${many}", from: "operator" } },
      },
`;

function changedFiles(names: Names, fields: Field[]): Record<string, string> {
  const schema = read("prisma/schema.prisma");
  const end = schema.indexOf("\n}\n", schema.indexOf("\nmodel Tenant {"));
  const nav = "src/config/nav.ts";
  const withIcon = read(nav).replace(/import \{\n([\s\S]*?)\} from "lucide-react";/, (_, list: string) => {
    const icons = new Set([...(list.match(/\w+/g) ?? []), names.icon]);
    return `import {\n${[...icons].sort().map((icon) => `  ${icon},\n`).join("")}} from "lucide-react";`;
  });
  return {
    "prisma/schema.prisma": `${schema.slice(0, end)}\n  ${names.camels} ${names.pascal}[]${schema.slice(end).trimEnd()}\n\n${server.model(names, fields)}`,
    // Below "Overview", with the other pages of a tenant.
    [nav]: insert(nav, '    ],\n  },\n  {\n    label: "Platform",\n', menuItem(names), withIcon),
    "eslint.config.mjs": insert("eslint.config.mjs", '  "@/lib/server/services/user.service",\n', `  "@/lib/server/services/${names.slug}.service",\n`),
    "tests/speed/fill.sql": insert("tests/speed/fill.sql", "ANALYZE;\n", tests.speedRows(names, fields)),
    "tests/speed/functions.speed.ts": insert("tests/speed/functions.speed.ts", "};\n\n/** These take the transaction", tests.speedCalls(names, fields)),
  };
}

/** From the words of the command. Throws with what is wrong before anything is made. */
export function makeFeature(words: string[]) {
  const option = (name: string) => words.find((word) => word.startsWith(`${name}=`))?.split("=")[1];
  const [slug, ...texts] = words.filter((word) => !/^\w+=/.test(word));
  if (!slug) throw new Error("Give it a name for one of them, and its fields.");
  const names = readNames(slug, option("plural"), option("icon"));
  const fields = readFields(texts);
  const created = newFiles(names, fields);
  const there = Object.keys(created).filter((path) => existsSync(join(root, path)));
  if (there.length) throw new Error(`There is one already: ${there.join(", ")}`);
  if (new RegExp(`^model ${names.pascal} `, "m").test(read("prisma/schema.prisma"))) {
    throw new Error(`prisma/schema.prisma has a table ${names.pascal} already. Use another name.`);
  }
  return { slug: names.slug, created, changed: changedFiles(names, fields) };
}
