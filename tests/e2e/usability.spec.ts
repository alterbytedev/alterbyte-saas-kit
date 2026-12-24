/**
 * Whether everyone can use each page: with the keyboard, a screen reader, bad
 * sight or a thumb. Opens every page of the menu and the public ones, so a new one is
 * checked by itself. What this cannot see is in docs/ai/usability.md.
 */
import AxeBuilder from "@axe-core/playwright";
import { devices, expect, test, type Page } from "@playwright/test";
import { dashboardNav } from "@/config/nav";
import { submitSignup } from "./auth-helpers";
import { deleteUser, inviteToNewTenant, makeSuperAdmin, markUserEmailVerified } from "./prepare-user";

const EMAIL = `e2e-usability-${Date.now()}@example.com`;
const PUBLIC = ["/home", "/home/userguide", "/login", "/signup", "/forgot-password", "/reset-password"];
const MENU = dashboardNav.flatMap(({ items }) => items.map(({ href }) => href)).filter((href) => href.startsWith("/dashboard"));

/** Show what a title looks like, next to their own. */
const HAS_EXAMPLE_TITLES: string[] = [
  // samples:start
  "/dashboard/samples/headers",
  // samples:end
];

const RULES = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const { viewport, userAgent, hasTouch, isMobile, deviceScaleFactor } = devices["Pixel 7"];
const phone = { viewport, userAgent, hasTouch, isMobile, deviceScaleFactor };

test.afterAll(() => deleteUser(EMAIL));

async function expectUsable(page: Page, path: string, kind: string) {
  await page.goto(path);
  await expect(page.locator("h1").first(), `${path}: has a title`).toBeVisible({ timeout: 60_000 });
  // Lists and charts come after the page.
  await page.waitForLoadState("networkidle");
  const { violations } = await new AxeBuilder({ page }).withTags(RULES).analyze();
  const found = violations.flatMap(({ id, help, nodes }) =>
    nodes.slice(0, 3).map(({ html, any }) => `${id}: ${help}. ${any[0]?.message ?? ""}\n    ${html.slice(0, 200)}`)
  );
  expect.soft(found, `${path} on a ${kind}:\n${found.join("\n")}`).toEqual([]);
  if (HAS_EXAMPLE_TITLES.includes(path)) return;
  expect.soft(await page.locator("h1").count(), `${path}: one title, so people know where they are`).toBe(1);
}

/** Every stop of the Tab key is on something people see, with a mark around it. */
async function expectKeyboardWorks(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  const lost: string[] = [];
  for (let stop = 0; stop < 25; stop++) {
    await page.keyboard.press("Tab");
    const problem = await page.evaluate(async () => {
      const element = document.activeElement;
      if (!element || element === document.body) return null;
      await Promise.all(element.getAnimations().map(({ finished }) => finished.catch(() => null)));
      const box = element.getBoundingClientRect();
      const name = element.outerHTML.slice(0, 120);
      if (box.width === 0 || box.height === 0) return `invisible: ${name}`;
      // The mark can be on the frame around it, or on the label of a hidden input.
      for (let part: Element | null = element; part && part !== document.body; part = part.parentElement) {
        const { outlineStyle, outlineWidth, boxShadow } = getComputedStyle(part);
        if ((outlineStyle !== "none" && outlineWidth !== "0px") || /[1-9]\d*(\.\d+)?px/.test(boxShadow)) return null;
      }
      return `no mark: ${name}`;
    });
    if (problem) lost.push(problem);
  }
  expect.soft(lost, `${path}: the keyboard gets lost`).toEqual([]);
}

test("everyone can use every page", async ({ page, browser }) => {
  test.setTimeout(20 * 60_000);
  for (const path of PUBLIC) await expectUsable(page, path, "computer");

  await inviteToNewTenant(EMAIL, "E2E Usability");
  await submitSignup(page, EMAIL, "password123");
  await markUserEmailVerified(EMAIL);
  await page.goto("/welcome");
  await page.getByRole("button", { name: "Accept" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await makeSuperAdmin(EMAIL);

  for (const path of MENU) await expectUsable(page, path, "computer");
  for (const path of ["/dashboard", "/dashboard/platform/users", "/dashboard/tenant", "/dashboard/settings"]) await expectKeyboardWorks(page, path);

  const small = await browser.newContext({ ...phone, storageState: await page.context().storageState() });
  const onPhone = await small.newPage();
  for (const path of MENU) await expectUsable(onPhone, path, "phone");
  await small.close();
});
