/**
 * Opens every page of the menu and the public ones once, and looks whether it is
 * tidy (docs/ai/page-patterns.md) and whether everyone can use it (docs/ai/usability.md).
 * A page that is added to src/config/nav.ts is checked by itself.
 *
 * While working on some pages: `PAGES=/dashboard/tenant,/login npx playwright test pages`.
 * That also makes pictures of them in test-results/pages, on a phone and large, light and dark.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { dashboardNav } from "@/config/nav";
import { submitSignup } from "./auth-helpers";
import { deleteUser, inviteToNewTenant, makeSuperAdmin, markUserEmailVerified } from "./prepare-user";

const EMAIL = `e2e-pages-${Date.now()}@example.com`;
const PUBLIC = ["/home", "/home/userguide", "/login", "/signup", "/forgot-password", "/reset-password"];
const MENU = dashboardNav.flatMap(({ items }) => items.map(({ href }) => href)).filter((href) => href.startsWith("/dashboard"));
/** Where the keyboard is followed from stop to stop: a list, a form, settings. */
const KEYBOARD = ["/dashboard/platform/users", "/dashboard/tenant", "/dashboard/settings"];

// samples:start
// The sample dashboard stands in front of the real one.
MENU.push("/dashboard?view=real");
// samples:end

const only = process.env.PAGES?.split(",");
const chosen = (paths: string[]) => paths.filter((path) => !only || only.includes(path));

/** Show what a title looks like, next to their own. */
const HAS_EXAMPLE_TITLES: string[] = [
  // samples:start
  "/dashboard/samples/headers",
  // samples:end
];

/** As in src/components/layout/Page.tsx. */
const LARGEST = { regular: 1152, narrow: 768, full: Infinity };
const RULES = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

test.afterAll(() => deleteUser(EMAIL));

async function expectUsable(page: Page, path: string, width: number) {
  const { violations } = await new AxeBuilder({ page }).withTags(RULES).analyze();
  const found = violations.flatMap(({ id, help, nodes }) =>
    nodes.slice(0, 3).map(({ html, any }) => `${id}: ${help}. ${any[0]?.message ?? ""}\n    ${html.slice(0, 200)}`)
  );
  expect.soft(found, `${path} at ${width}px:\n${found.join("\n")}`).toEqual([]);
}

async function expectNoSidewaysScroll(page: Page, path: string, width: number) {
  const tooWide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect.soft(tooWide, `${path}: scrolls sideways at ${width}px`).toBeLessThanOrEqual(0);
}

async function takePictures(page: Page, path: string) {
  const name = path.replace(/\W+/g, "-").replace(/^-/, "");
  for (const dark of [false, true]) {
    await page.evaluate((on) => document.documentElement.classList.toggle("dark", on), dark);
    for (const width of [360, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      // Colours change slowly, and charts measure themselves again.
      await page.waitForTimeout(1000);
      await page.screenshot({ path: `test-results/pages/${name}-${width}-${dark ? "dark" : "light"}.png` });
    }
  }
}

/** Opens a page on a large screen, and makes that smaller without loading it again. */
async function checkPage(page: Page, path: string, checkLarge?: () => Promise<void>) {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto(path);
  await expect(page.locator("h1").first(), `${path}: has a title`).toBeVisible({ timeout: 60_000 });
  // Lists and charts come after the page.
  await page.waitForLoadState("networkidle");
  await checkLarge?.();
  await expectUsable(page, path, 1600);
  if (!HAS_EXAMPLE_TITLES.includes(path)) {
    expect.soft(await page.locator("h1").count(), `${path}: one title, so people know where they are`).toBe(1);
  }
  for (const width of [1280, 768, 360]) {
    await page.setViewportSize({ width, height: 800 });
    // Charts and tables measure themselves after the window changed.
    await page.waitForTimeout(200);
    await expectNoSidewaysScroll(page, path, width);
  }
  await expectUsable(page, path, 360);
  if (only) await takePictures(page, path);
}

/** Every page starts at the same place, has one of three widths, and its parts fill it. */
async function measureFrame(page: Page, path: string) {
  const frame = page.locator("[data-page]");
  await expect(frame, `${path}: one Page`).toHaveCount(1);
  const found = await frame.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const room = element.closest("main")!;
    const { paddingLeft, paddingRight } = getComputedStyle(room);
    return {
      width: element.getAttribute("data-page") as keyof { regular: 1; full: 1; narrow: 1 },
      left: Math.round(box.left),
      size: Math.round(box.width),
      available: Math.round(room.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight)),
      // Closed dialogs have no height.
      parts: [...element.children]
        .filter((part) => part.getBoundingClientRect().height > 0 && part.tagName !== "DIALOG")
        .map((part) => Math.round(part.getBoundingClientRect().width)),
    };
  });
  expect.soft(found.size, `${path}: is ${found.width}`).toBe(Math.min(LARGEST[found.width], found.available));
  for (const part of found.parts) {
    expect.soft(part, `${path}: every part fills the width of the page`).toBeGreaterThanOrEqual(found.size - 1);
  }
  return found.left;
}

/** Every stop of the Tab key is on something people see, with a mark around it. */
async function expectKeyboardWorks(page: Page, path: string) {
  await page.setViewportSize({ width: 1280, height: 800 });
  const lost: string[] = [];
  for (let stop = 0; stop < 40; stop++) {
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

test("every page is tidy, and everyone can use it", async ({ page }) => {
  test.setTimeout(15 * 60_000);
  for (const path of chosen(PUBLIC)) await checkPage(page, path);
  if (chosen(MENU).length === 0) return;

  await inviteToNewTenant(EMAIL, "E2E Pages");
  await submitSignup(page, EMAIL, "password123");
  await markUserEmailVerified(EMAIL);
  await page.goto("/welcome");
  await page.getByRole("button", { name: "Accept" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await makeSuperAdmin(EMAIL);

  let left: number | undefined;
  for (const path of chosen(MENU)) {
    await checkPage(page, path, async () => {
      const own = await measureFrame(page, path);
      left ??= own;
      expect.soft(own, `${path}: starts where the other pages start`).toBe(left);
    });
    if (KEYBOARD.includes(path)) await expectKeyboardWorks(page, path);
  }
});
