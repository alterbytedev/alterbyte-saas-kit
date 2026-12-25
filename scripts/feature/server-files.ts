import type { Field, Names } from "./fields";

const lines = (items: (string | false)[], indent = "") => items.filter(Boolean).map((item) => `${indent}${item}`).join("\n");
const choicesOf = (names: Names, field: Field) => `${names.upper}_${field.name.replace(/([A-Z])/g, "_$1").toUpperCase()}`;
const has = (fields: Field[], type: Field["type"]) => fields.some((field) => field.type === type);

const COLUMNS = { text: "String", long: "String", whole: "Int", money: "Decimal", day: "DateTime", yesno: "Boolean", choice: "String" };
const EXTRAS = { text: "", long: "", whole: "", money: " @db.Decimal(12, 2)", day: " @db.Date", yesno: " @default(false)", choice: "" };

export function model(names: Names, fields: Field[]) {
  return `model ${names.pascal} {
  id        String   @id @default(cuid())
  tenantId  String
${lines(
  fields.flatMap(({ name, type, optional, choices }) => [
    type === "choice" && `/// ${choices.map((choice) => `"${choice}"`).join(", ")}`,
    `${name} ${COLUMNS[type]}${optional ? "?" : ""}${type === "choice" ? ` @default("${choices[0]}")` : EXTRAS[type]}`,
  ]),
  "  "
)}
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([tenantId, createdAt])
}
`;
}

function rule({ type, optional, label }: Field, choices: string) {
  const name = label.toLowerCase();
  const end = optional ? ".optional()" : "";
  switch (type) {
    case "text":
      return `z.string().trim()${optional ? "" : `.min(1, "Enter the ${name}")`}.max(120, "Use at most 120 characters")${end}`;
    case "long":
      return `z.string().trim()${optional ? "" : `.min(1, "Enter the ${name}")`}.max(2000, "Use at most 2000 characters")${end}`;
    case "whole":
      return `z.number("Enter a number").int("Use a whole number").min(0, "Use 0 or more").max(1_000_000_000, "This number is too large")${end}`;
    case "money":
      return `z.number("Enter an amount").min(0, "Use 0 or more").multipleOf(0.01, "Use at most 2 decimals").max(9_999_999_999, "This amount is too large")${end}`;
    case "day":
      return `z.iso.date("Choose a day")${end}`;
    case "yesno":
      return "z.boolean()";
    case "choice":
      return `z.enum(${choices}, "Choose one")`;
  }
}

const VALUES = { text: "string", long: "string", whole: "number", money: "number", day: "string", yesno: "boolean", choice: "" };

export function validation(names: Names, fields: Field[]) {
  const { pascal, camel, one } = names;
  const label = (choice: string) => choice.charAt(0).toUpperCase() + choice.slice(1).replaceAll("-", " ");
  return `import { z } from "zod";

${fields
  .filter(({ type }) => type === "choice")
  .map((field) => {
    const all = choicesOf(names, field);
    return `export const ${all} = [${field.choices.map((choice) => `"${choice}"`).join(", ")}] as const;
export type ${pascal}${field.pascal} = (typeof ${all})[number];

export const ${all}_LABELS: Record<${pascal}${field.pascal}, string> = {
${lines(field.choices.map((choice) => `${/^[a-z]\w*$/.test(choice) ? choice : `"${choice}"`}: "${label(choice)}",`), "  ")}
};

`;
  })
  .join("")}/** The form checks with it in the browser, the action again on the server. */
export const ${camel}Schema = z.object({
${lines(fields.map((field) => `${field.name}: ${rule(field, choicesOf(names, field))},`), "  ")}
});

export type ${pascal}Input = z.infer<typeof ${camel}Schema>;

/** One ${one} as pages and the browser get it: plain values${has(fields, "day") ? ', a day as "2027-01-31"' : ""}. */
export interface ${pascal}Item {
  id: string;
${lines(fields.map((field) => `${field.name}: ${field.type === "choice" ? `${pascal}${field.pascal}` : VALUES[field.type]}${field.optional ? " | null" : ""};`), "  ")}
  createdAt: string;
}
`;
}

/** From the database to plain values. Text, numbers and yes or no are plain already. */
function toPlain(names: Names, { name, type, optional, pascal }: Field) {
  const dot = optional ? "?." : ".";
  const end = optional ? " ?? null" : "";
  if (type === "money") return `${name}: row.${name}${dot}toNumber()${end},`;
  if (type === "day") return `${name}: row.${name}${dot}toISOString().slice(0, 10)${end},`;
  return type === "choice" && `${name}: row.${name} as ${names.pascal}${pascal},`;
}

/** From the form to the database. An optional field that is left empty is cleared. */
function toStored({ name, type, optional }: Field) {
  if (type === "day") return optional ? `${name}: input.${name} ? new Date(input.${name}) : null,` : `${name}: new Date(input.${name}),`;
  return optional && `${name}: input.${name} ${type === "text" || type === "long" ? "||" : "??"} null,`;
}

export function service(names: Names, fields: Field[]) {
  const { pascal, pascals, camel, one, slug, upper } = names;
  const title = fields[0].name;
  const choices = fields.filter(({ type }) => type === "choice");
  const searched = fields.filter(({ type }) => type === "text");
  const contains = `{ contains: query.search, mode: "insensitive" }`;
  const search =
    searched.length === 1 ? `{ ${title}: ${contains} }` : `{ OR: [${searched.map(({ name }) => `{ ${name}: ${contains} }`).join(", ")}] }`;
  const types = [...choices.map((field) => `${pascal}${field.pascal}`), `${pascal}Input`, `${pascal}Item`].sort();
  const stored = lines(fields.map(toStored), "    ");
  const canBeEmpty = fields.filter(({ optional, type }) => optional && type !== "long").map(({ name }) => `"${name}"`);
  const order = canBeEmpty.length
    ? `[
        // What is empty comes last, both ways.
        { [query.sort]: [${canBeEmpty.join(", ")}].includes(query.sort) ? { sort: query.order, nulls: "last" } : query.order },
        // Rows with the same value keep their place from page to page.
        { id: "asc" },
      ]`
    : `[{ [query.sort]: query.order }, { id: "asc" }]`;
  return `import "server-only";

import type { Prisma } from "@/generated/prisma";
import type { ListQuery } from "@/lib/server/api-helpers";
import { prisma } from "@/lib/server/prisma";
import { logActivity, type ActivityContext } from "@/lib/server/services/activity.service";
import type { ${types.join(", ")} } from "@/lib/validation/${slug}";

const select = {
  id: true,
${lines(fields.map(({ name }) => `${name}: true,`), "  ")}
  createdAt: true,
} satisfies Prisma.${pascal}Select;

function toItem(row: Prisma.${pascal}GetPayload<{ select: typeof select }>): ${pascal}Item {
  return {
    ...row,
${lines([...fields.map((field) => toPlain(names, field)), "createdAt: row.createdAt.toISOString(),"], "    ")}
  };
}

${stored ? `function toData(input: ${pascal}Input) {
  return {
    ...input,
${stored}
  };
}
` : `const toData = (input: ${pascal}Input) => input;
`}
/** Fields the list may be sorted by. The first is the default. */
export const ${upper}_SORT_FIELDS = ["createdAt", ${fields.filter(({ type }) => type !== "long").map(({ name }) => `"${name}"`).join(", ")}] as const;

${choices.length ? `export interface ${pascal}Query extends ListQuery<(typeof ${upper}_SORT_FIELDS)[number]> {
${lines(choices.map((field) => `${field.name}?: ${pascal}${field.pascal};`), "  ")}
}` : `export type ${pascal}Query = ListQuery<(typeof ${upper}_SORT_FIELDS)[number]>;`}

/** Every query names the tenant, so a guessed id never reaches someone else's row. */
export async function list${pascals}(tenantId: string, query: ${pascal}Query) {
  const where: Prisma.${pascal}WhereInput = {
    tenantId,
    ...(query.search && ${search}),
${lines(choices.map(({ name }) => `...(query.${name} && { ${name}: query.${name} }),`), "    ")}
  };
  const [rows, total] = await Promise.all([
    prisma.${camel}.findMany({
      where,
${canBeEmpty.length ? "" : "      // Rows with the same value keep their place from page to page.\n"}      orderBy: ${order},
      skip: query.skip,
      take: query.take,
      select,
    }),
    prisma.${camel}.count({ where }),
  ]);
  return { items: rows.map(toItem), total };
}

export async function create${pascal}(ctx: ActivityContext, input: ${pascal}Input): Promise<void> {
  await prisma.${camel}.create({ data: { ...toData(input), tenantId: ctx.tenant.id } });
  await logActivity(ctx, "${slug}.created", \`added the ${one} “\${input.${title}}”\`);
}

/** False when it does not exist or belongs to another tenant. */
export async function update${pascal}(ctx: ActivityContext, id: string, input: ${pascal}Input): Promise<boolean> {
  const { count } = await prisma.${camel}.updateMany({ where: { id, tenantId: ctx.tenant.id }, data: toData(input) });
  if (count > 0) await logActivity(ctx, "${slug}.updated", \`changed the ${one} “\${input.${title}}”\`);
  return count > 0;
}

/** False when it does not exist or belongs to another tenant. */
export async function delete${pascal}(ctx: ActivityContext, id: string): Promise<boolean> {
  const tenantId = ctx.tenant.id;
  const row = await prisma.${camel}.findFirst({ where: { id, tenantId }, select: { ${title}: true } });
  if (!row) return false;
  const { count } = await prisma.${camel}.deleteMany({ where: { id, tenantId } });
  if (count > 0) await logActivity(ctx, "${slug}.deleted", \`deleted the ${one} “\${row.${title}}”\`);
  return count > 0;
}
`.replace(/^\n(  \};)/gm, "$1");
}

export function actions({ pascal, camel, slug, slugs, one }: Names) {
  const missing = `This ${one} does not exist any more.`;
  return `"use server";

import { revalidatePath } from "next/cache";
import { parseForm, type ActionResult } from "@/lib/forms";
import { withActionPermission } from "@/lib/server/action-helpers";
import * as service from "@/lib/server/services/${slug}.service";
import { getActiveTenant } from "@/lib/server/tenant";
import { ${camel}Schema } from "@/lib/validation/${slug}";

const PAGE = "/dashboard/${slugs}";
const MISSING = "${missing}";

export async function add${pascal}(formData: FormData): Promise<ActionResult> {
  return withActionPermission(["${slug}:edit"], async (user) => {
    const parsed = parseForm(${camel}Schema, formData);
    if (!parsed.success) return parsed;
    await service.create${pascal}({ tenant: await getActiveTenant(user), user }, parsed.data);
    revalidatePath(PAGE);
    return { success: true };
  });
}

/** Used with \`bind(null, id)\`. The id is not trusted: the tenant decides what can be changed. */
export async function update${pascal}(id: string, formData: FormData): Promise<ActionResult> {
  return withActionPermission(["${slug}:edit"], async (user) => {
    const parsed = parseForm(${camel}Schema, formData);
    if (!parsed.success) return parsed;
    const tenant = await getActiveTenant(user);
    if (!(await service.update${pascal}({ tenant, user }, id, parsed.data))) return { error: MISSING };
    revalidatePath(PAGE);
    return { success: true };
  });
}

export async function delete${pascal}(id: string): Promise<ActionResult> {
  return withActionPermission(["${slug}:edit"], async (user) => {
    const tenant = await getActiveTenant(user);
    if (!(await service.delete${pascal}({ tenant, user }, id))) return { error: MISSING };
    revalidatePath(PAGE);
    return { success: true };
  });
}
`;
}

export function route(names: Names, fields: Field[]) {
  const { pascals, slug, upper, many } = names;
  const choices = fields.filter(({ type }) => type === "choice");
  return `import { NextResponse } from "next/server";
import { parseListQuery, withPermissionAndRateLimit } from "@/lib/server/api-helpers";
import { ${upper}_SORT_FIELDS, list${pascals} } from "@/lib/server/services/${slug}.service";
import { getActiveTenant } from "@/lib/server/tenant";
${choices.length ? `import { ${choices.map((field) => choicesOf(names, field)).join(", ")} } from "@/lib/validation/${slug}";\n` : ""}
/** One page of the ${many} of the tenant the person is in, for the table. */
export const GET = withPermissionAndRateLimit(["${slug}:read"], async (request, user) => {
  const params = request.nextUrl.searchParams;
  const tenant = await getActiveTenant(user);
  const { items, total } = await list${pascals}(tenant.id, {
    ...parseListQuery(params, ${upper}_SORT_FIELDS),
${lines(choices.map((field) => `${field.name}: ${choicesOf(names, field)}.find((value) => value === params.get("${field.name}")),`), "    ")}
  });
  return NextResponse.json({ data: items, total });
});
`.replace(/,\n\n  \}\);/, ",\n  });");
}
