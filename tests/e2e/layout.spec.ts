/**
 * Opens every page of the menu and measures it, so a page that is added to
 * src/config/nav.ts is checked by itself. The rules are in docs/ai/page-patterns.md.
 */
import { expect, test } from "@playwright/test";
import { dashboardNav } from "@/config/nav";
import { submitSignup } from "./auth-helpers";
import { deleteUser, inviteToNewTenant, makeSuperAdmin, markUserEmailVerified } from "./prepare-user";

const EMAIL = `e2e-layout-${Date.now()}@example.com`;
const paths = dashboardNav
  .flatMap(({ items }) => items.map(({ href }) => href))
  .filter((href) => href.startsWith("/dashboard"));

/** As in src/components/layout/Page.tsx. */
const LARGEST = { regular: 1152, narrow: 768, full: Infinity };

test.afterAll(() => deleteUser(EMAIL));

test("every page is tidy", async ({ page }) => {
  test.setTimeout(15 * 60_000);
  await inviteToNewTenant(EMAIL, "E2E Layout");
  await submitSignup(page, EMAIL, "password123");
  await markUserEmailVerified(EMAIL);
  await page.goto("/welcome");
  await page.getByRole("button", { name: "Accept" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await makeSuperAdmin(EMAIL);

  let left: number | undefined;
  for (const path of paths) {
    await page.setViewportSize({ width: 1600, height: 1000 });
    await page.goto(path);
    const frame = page.locator("[data-page]");
    await expect(frame, `${path}: one Page`).toHaveCount(1, { timeout: 60_000 });

    const found = await frame.evaluate((element) => {
      const box = element.getBoundingClientRect();
      const room = element.closest("main")!;
      const { paddingLeft, paddingRight } = getComputedStyle(room);
      return {
        width: element.getAttribute("data-page") as "regular" | "full" | "narrow",
        left: Math.round(box.left),
        size: Math.round(box.width),
        available: Math.round(room.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight)),
        // Closed dialogs have no height.
        parts: [...element.children]
          .filter((part) => part.getBoundingClientRect().height > 0 && part.tagName !== "DIALOG")
          .map((part) => Math.round(part.getBoundingClientRect().width)),
      };
    });
    left ??= found.left;
    expect.soft(found.left, `${path}: starts where the other pages start`).toBe(left);
    expect.soft(found.size, `${path}: is ${found.width}`).toBe(Math.min(LARGEST[found.width], found.available));
    for (const part of found.parts) {
      expect.soft(part, `${path}: every part fills the width of the page`).toBeGreaterThanOrEqual(found.size - 1);
    }

    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      // Charts and tables measure themselves after the window changed.
      await page.waitForTimeout(200);
      const tooWide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect.soft(tooWide, `${path}: scrolls sideways at ${width}px`).toBeLessThanOrEqual(0);
    }
  }
});
