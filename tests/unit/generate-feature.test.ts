import { existsSync, readFileSync } from "node:fs";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { makeFeature } from "../../scripts/feature/make";

/**
 * The templates of `npm run generate:feature` use components and helpers by name. This finds
 * the ones that were renamed. Changed a template? Also generate a feature with every type of
 * field, run `npm run check` on it, look at it, and throw it away.
 */
const all = ["purchase-order", "number:text", "supplier:text?", "notes:long?", "amount:money", "discount:money?", "pieces:whole", "orderedOn:day", "dueDate:day?", "urgent:yesno", "status:open|part-paid"];
const { created, changed } = makeFeature(all);

const toFile = (address: string) =>
  [".ts", ".tsx", "/index.ts"].map((end) => address.replace("@/", "src/") + end).find((path) => created[path] || existsSync(path));

describe("a generated feature", () => {
  it.each(Object.entries(created))("%s can be read, and uses what exists", (path, source) => {
    const { diagnostics } = ts.transpileModule(source, { reportDiagnostics: true, fileName: path, compilerOptions: { jsx: ts.JsxEmit.Preserve } });
    expect(diagnostics?.map(({ messageText }) => messageText)).toEqual([]);

    const missing = [...source.matchAll(/^import (?:type )?\{([^}]+)\} from "(@\/[^"]+)";/gm)].flatMap(([, names, address]) => {
      if (address === "@/generated/prisma") return [];
      const file = toFile(address);
      if (!file) return [address];
      const text = created[file] ?? readFileSync(file, "utf8");
      return names.split(",").map((name) => name.replace(/\btype\b/, "").trim()).filter((name) => name && !new RegExp(`\\b${name}\\b|export \\*`).test(text)).map((name) => `${name} of ${address}`);
    });
    expect(missing, "Change the template in scripts/feature").toEqual([]);
  });

  it("belongs to a tenant, and is in the menu, the lint list and the tests of speed", () => {
    expect(changed["prisma/schema.prisma"]).toMatch(/model PurchaseOrder \{[^}]*tenantId +String/);
    expect(changed["src/config/nav.ts"]).toContain('permission: "purchase-order:read"');
    expect(changed["eslint.config.mjs"]).toContain('"@/lib/server/services/purchase-order.service"');
    expect(changed["tests/speed/fill.sql"]).toContain('INSERT INTO "PurchaseOrder"');
    expect(changed["tests/speed/functions.speed.ts"]).toContain('"purchase-order.listPurchaseOrders"');
  });

  it.each([
    [[], "name"],
    [["Invoice", "number:text"], "small letters"],
    [["invoice"], "first field"],
    [["invoice", "amount:money"], "first field"],
    [["invoice", "number:text", "due:date"], "not a type"],
    [["invoice", "number:text", "status:open|open"], "double choice"],
    [["invoice", "number:text", "status:open|paid?"], "cannot be optional"],
    [["invoice", "number:text", "createdAt:day"], "already"],
    [["tenant", "name:text"], "already"],
  ])("says what is wrong with %j", (words, message) => {
    expect(() => makeFeature(words)).toThrow(message);
  });
});
