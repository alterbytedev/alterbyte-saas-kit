/** The real Python service of services/automation, the real app and the real bell. */
import { existsSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { submitSignup } from "./auth-helpers";
import { deleteUser, inviteToNewTenant, markUserEmailVerified } from "./prepare-user";

const EMAIL = `e2e-systems-${Date.now()}@example.com`;
test.skip(!existsSync("services/automation/.venv"), "Install the packages of services/automation, see docs/guide/other-systems.md");
test.afterAll(() => deleteUser(EMAIL));

test("Python answers, works in the background and sends news", async ({ page, request }) => {
  test.setTimeout(3 * 60_000);
  await inviteToNewTenant(EMAIL, "E2E Systems");
  await submitSignup(page, EMAIL, "password123");
  await markUserEmailVerified(EMAIL);
  await page.goto("/welcome");
  await page.getByRole("button", { name: "Accept" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto("/dashboard/samples/systems");
  const main = page.getByRole("main");

  await test.step("a quick answer", async () => {
    await page.getByLabel("Amounts").fill("1, two");
    await page.getByRole("button", { name: "Calculate" }).click();
    await expect(page.getByText("Use numbers")).toBeVisible();
    await page.getByLabel("Amounts").fill("1, 2, 6");
    await page.getByRole("button", { name: "Calculate" }).click();
    await expect(main.getByText("2.16")).toBeVisible({ timeout: 30_000 });
  });

  await test.step("long work, with progress", async () => {
    await page.getByRole("button", { name: "Sales forecast", exact: true }).click();
    const newest = main.getByRole("listitem").first();
    await expect(newest.getByText(/^[1-9]0%$/)).toBeVisible({ timeout: 30_000 });
    await expect(newest.getByText("Done")).toBeVisible({ timeout: 30_000 });
  });

  await test.step("news", async () => {
    await page.getByRole("button", { name: "Check the stock" }).click();
    await expect(page.getByText("Asked. Watch the bell.")).toBeVisible();
    // The bell looks once a minute, and at once on a new page.
    await expect(async () => {
      await page.reload();
      await page.getByRole("button", { name: /^Notifications/ }).click();
      await expect(page.getByText("Desk lamp is almost sold out")).toBeVisible({ timeout: 2000 });
    }).toPass({ timeout: 30_000 });
  });

  await test.step("nobody else can send news", async () => {
    const answer = await request.post("/api/webhooks/automation", { data: { type: "stock.low", data: {} } });
    expect(answer.status()).toBe(401);
  });
});
