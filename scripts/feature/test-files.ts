import type { Field, Names } from "./fields";

/** An example as the form checks it, in code. */
const example = ({ name, type, choices }: Field) => ({
  text: `"${name} 1"`, long: `"${name} 1"`, whole: "3", money: "12.5", day: '"2027-01-31"', yesno: "true", choice: `"${choices[0]}"`,
})[type];
/** The same as a browser sends it. */
const sent = (field: Field) => (field.type === "yesno" ? '"on"' : /^"/.test(example(field)) ? example(field) : `"${example(field)}"`);

export function unitTest({ pascal, pascals, camel, slug }: Names, fields: Field[]) {
  const title = fields[0].name;
  const object = (value: (field: Field) => string) => `{ ${fields.map((field) => `${field.name}: ${value(field)}`).join(", ")} }`;
  return `import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, asked, logActivity } = vi.hoisted(() => ({
  db: { ${camel}: { findMany: vi.fn(), findFirst: vi.fn(), count: vi.fn(), create: vi.fn(), updateMany: vi.fn(), deleteMany: vi.fn() } },
  asked: vi.fn(),
  logActivity: vi.fn(),
}));
const TENANT = "mine";

vi.mock("@/lib/server/prisma", () => ({ prisma: db }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/server/services/activity.service", () => ({ logActivity }));
vi.mock("@/lib/server/tenant", () => ({ getActiveTenant: async () => ({ id: TENANT }) }));
// The guards have their own tests; here they only say which permission is asked.
vi.mock("@/lib/server/action-helpers", () => ({
  withActionPermission: async (permissions: string[], run: (user: { id: string }) => unknown) => (asked(permissions), run({ id: "me" })),
}));

import * as actions from "@/lib/server/${slug}-actions";
import * as service from "@/lib/server/services/${slug}.service";

const ctx = { tenant: { id: TENANT }, user: { id: "me", email: "me@example.com" } };
const input = ${object((field) => (field.type === "choice" ? `${example(field)} as const` : example(field)))};
const form = (changed: Record<string, string> = {}) => {
  const data = new FormData();
  Object.entries({ ...${object(sent)}, ...changed }).forEach(([name, value]) => data.set(name, value));
  return data;
};

beforeEach(() => {
  vi.resetAllMocks();
  db.${camel}.findMany.mockResolvedValue([]);
  db.${camel}.count.mockResolvedValue(0);
  db.${camel}.updateMany.mockResolvedValue({ count: 1 });
  db.${camel}.deleteMany.mockResolvedValue({ count: 1 });
});

describe("${pascal}: every query names the tenant", () => {
  it("lists only what is of the tenant", async () => {
    await service.list${pascals}(TENANT, { skip: 20, take: 20, sort: "createdAt", order: "desc", search: "x" });
    const [{ where, skip, take }] = db.${camel}.findMany.mock.calls[0];
    expect(where).toMatchObject({ tenantId: TENANT });
    expect([skip, take]).toEqual([20, 20]);
    expect(db.${camel}.count).toHaveBeenCalledWith({ where });
  });

  it("writes the tenant itself, and the activity log", async () => {
    await service.create${pascal}(ctx, input);
    expect(db.${camel}.create.mock.calls[0][0].data).toMatchObject({ ${title}: input.${title}, tenantId: TENANT });
    expect(logActivity).toHaveBeenCalledWith(ctx, "${slug}.created", expect.stringContaining(input.${title}));
  });

  it("does not change or delete one of another tenant, and logs nothing", async () => {
    db.${camel}.updateMany.mockResolvedValue({ count: 0 });
    db.${camel}.findFirst.mockResolvedValue(null);
    expect(await service.update${pascal}(ctx, "other", input)).toBe(false);
    expect(await service.delete${pascal}(ctx, "other")).toBe(false);
    const where = { id: "other", tenantId: TENANT };
    expect(db.${camel}.updateMany.mock.calls[0][0].where).toEqual(where);
    expect(db.${camel}.findFirst.mock.calls[0][0].where).toEqual(where);
    expect(db.${camel}.deleteMany).not.toHaveBeenCalled();
    expect(logActivity).not.toHaveBeenCalled();
  });
});

describe("${pascal}: actions", () => {
  it("need the permission to edit", async () => {
    db.${camel}.findFirst.mockResolvedValue({ ${title}: "Old" });
    expect(await actions.add${pascal}(form())).toEqual({ success: true });
    expect(await actions.update${pascal}("one", form())).toEqual({ success: true });
    expect(await actions.delete${pascal}("one")).toEqual({ success: true });
    expect(asked.mock.calls).toEqual(Array(3).fill([["${slug}:edit"]]));
  });

  it("refuse wrong input at its field, and save nothing", async () => {
    expect(await actions.add${pascal}(form({ ${title}: " " }))).toMatchObject({ fieldErrors: { ${title}: expect.any(String) } });
    expect(db.${camel}.create).not.toHaveBeenCalled();
  });
});
`;
}

/** Fifty thousand rows, a fifth of them in the tenant that is measured. */
export function speedRows({ pascal, slug, one }: Names, fields: Field[]) {
  const quote = (text: string) => `'${text}'`;
  const value = ({ name, type, choices }: Field) => ({
    text: `'${name === fields[0].name ? one : name} ' || n`, long: `'Some text ' || n`, whole: "n % 100", money: "n % 1000 + 0.5",
    day: "current_date + n % 300", yesno: "n % 2 = 0", choice: `(ARRAY[${choices.map(quote).join(", ")}])[n % ${choices.length} + 1]`,
  })[type];
  return `INSERT INTO "${pascal}" (id, "tenantId", ${fields.map(({ name }) => `"${name}"`).join(", ")}, "createdAt", "updatedAt")
SELECT '${slug}' || n, 't' || (n % 5), ${fields.map(value).join(", ")}, now() - n * interval '5 minutes', now()
FROM generate_series(1, 50000) n;

`;
}

export function speedCalls({ pascal, pascals, slug, one }: Names, fields: Field[]) {
  // Another name each time, so it still works when the table gets "no two with the same".
  const input = (word: string) => `{ ${fields.map((field, index) => `${field.name}: ${index === 0 ? `\`${word} \${n}\`` : example(field)}`).join(", ")} }`;
  return `  "${slug}.list${pascals}": read(() => ["t0", { ...list, sort: "createdAt", search: "${one} 1" }]),
  "${slug}.create${pascal}": change((n) => [context, ${input("new")}]),
  "${slug}.update${pascal}": change((n) => [context, "${slug}5", ${input("changed")}]),
  "${slug}.delete${pascal}": change((n) => [context, \`${slug}\${5 * (n + 10)}\`]),
`;
}
