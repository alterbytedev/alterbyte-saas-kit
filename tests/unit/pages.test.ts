import { globSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import { describe, expect, it } from "vitest";
import { dashboardNav } from "@/config/nav";
import { PERMISSION_GROUPS, PERMISSIONS, PLATFORM_PERMISSIONS } from "@/lib/rbac";

const items = dashboardNav.flatMap((section) => section.items);
const menuPages = items.filter((item) => item.href.startsWith("/dashboard"));
const pages = globSync("src/app/dashboard/**/page.tsx").map((file) => ({
  route: `/${dirname(file).replaceAll("\\", "/").slice("src/app/".length)}`,
  source: readFileSync(file, "utf8"),
}));

describe("dashboard pages", () => {
  it("are all found", () => {
    expect(pages.length).toBeGreaterThan(4);
  });

  it.each(pages)("$route checks access and is on the Roles page", ({ route, source }) => {
    const address = /await requirePageAccess\(\s*"([^"]+)"/.exec(source)?.[1];
    const menuPage = menuPages
      .filter(({ href }) => route === href || (href !== "/dashboard" && route.startsWith(`${href}/`)))
      .sort((a, b) => b.href.length - a.href.length)[0];
    expect(menuPage, `add ${route} to src/config/nav.ts`).toBeDefined();
    expect(address, `start the page with requirePageAccess("${menuPage?.href}")`).toBe(menuPage?.href);
  });

  it("have a permission and exist", () => {
    for (const { href, permission } of menuPages) {
      expect(permission, href).toMatch(/^[a-z][a-z-]*:[a-z][a-z-]*$/);
      expect(pages.map(({ route }) => route)).toContain(href);
    }
  });

  it("belong to the platform when they are under /dashboard/platform, and else say who can open them", () => {
    for (const { href, platform, from } of menuPages) {
      expect(platform ?? false, href).toBe(href.startsWith("/dashboard/platform/"));
      expect(from !== undefined, `${href} needs "from" or "platform"`).toBe(!platform);
    }
  });
});

describe("permissions", () => {
  it("each open a page or allow one action, never both", () => {
    const keys = PERMISSION_GROUPS.flatMap(({ permission, actions }) => [
      permission,
      ...actions.map((action) => action.permission),
    ]);
    expect(new Set(keys).size).toBe(keys.length);
    expect([...PERMISSIONS].sort()).toEqual(keys.sort());
  });

  it("are grouped when pages share one", () => {
    const site = PERMISSION_GROUPS.find(({ permission }) => permission === "platform:site");
    expect(PLATFORM_PERMISSIONS).toEqual(["platform:tenants", "platform:users", "platform:site", "platform:errors"]);
    expect(site?.label).toBe("Roles and Site settings");
    expect(site?.pages.map(({ href }) => href)).toEqual([
      "/dashboard/platform/roles",
      "/dashboard/platform/site",
    ]);
  });
});
