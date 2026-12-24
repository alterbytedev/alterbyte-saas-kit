/** Real tasks of ten seconds, with the real server and the real bell. */
import { expect, test } from "@playwright/test";
import { submitSignup } from "./auth-helpers";
import { deleteUser, inviteToNewTenant, markUserEmailVerified } from "./prepare-user";

const EMAIL = `e2e-tasks-${Date.now()}@example.com`;
test.afterAll(() => deleteUser(EMAIL));

test("work goes on in the background, and the bell tells how it went", async ({ page }) => {
  test.setTimeout(4 * 60_000);
  await inviteToNewTenant(EMAIL, "E2E Tasks");
  await submitSignup(page, EMAIL, "password123");
  await markUserEmailVerified(EMAIL);
  await page.goto("/welcome");
  await page.getByRole("button", { name: "Accept" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.goto("/dashboard/samples/tasks");
  const newest = page.getByRole("main").getByRole("listitem").first();
  const openBell = () => page.getByRole("button", { name: /^Notifications, \d+ new/ }).click();

  await test.step("pause, resume and done", async () => {
    await page.getByRole("button", { name: "Monthly report", exact: true }).click();
    await expect(newest.getByText("3 of 10")).toBeVisible({ timeout: 30_000 });
    await newest.getByRole("button", { name: "Pause Monthly report" }).click();
    await expect(newest.getByText("Paused")).toBeVisible();
    await openBell();
    await expect(page.getByText("Monthly report is paused")).toBeVisible();
    await page.keyboard.press("Escape");
    // It really stands still.
    await page.waitForTimeout(2500);
    const place = await newest.getByText(/ of 10/).textContent();
    await page.waitForTimeout(2500);
    await expect(newest.getByText(place!)).toBeVisible();

    await newest.getByRole("button", { name: "Resume Monthly report" }).click();
    await expect(newest.getByText("Done")).toBeVisible({ timeout: 20_000 });
    await openBell();
    await expect(page.getByText("Monthly report is done")).toBeVisible();
    await expect(page.getByText("Monthly report is paused")).toBeHidden();
    await page.keyboard.press("Escape");
  });

  await test.step("goes on while the person is on another page", async () => {
    await page.getByRole("button", { name: "Work of another system" }).click();
    await expect(newest.getByText("Running")).toBeVisible();
    await page.getByRole("link", { name: "Overview" }).first().click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole("button", { name: /^Notifications, [1-9]/ })).toBeVisible({ timeout: 30_000 });
    await openBell();
    await page.getByText("Order export is done").click();
    await expect(page).toHaveURL(/samples\/tasks\?task=/);
    await expect(newest.getByText("100%")).toBeVisible();
  });
});
