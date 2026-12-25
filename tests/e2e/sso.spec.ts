/** From the other website to this one without signing in again, and out again. See other-website.mts. */
import { expect, test } from "@playwright/test";
import { deleteUser, inviteToNewTenant, makeSuperAdmin } from "./prepare-user";

const OTHER = "http://localhost:3999";
const EMAIL = `e2e-sso-${Date.now()}@example.com`;
test.afterAll(() => deleteUser(EMAIL));

test("people come from the other website without signing in again", async ({ page, playwright }) => {
  test.setTimeout(3 * 60_000);
  const signInThere = (email: string, more = "") => page.goto(`${OTHER}/sign-in?email=${encodeURIComponent(email)}${more}`);
  const openApp = () => page.getByRole("link", { name: "Open the app" }).click();

  await test.step("not without an invitation, nor with an address nobody confirmed", async () => {
    await signInThere(EMAIL);
    await openApp();
    await expect(page.getByText("Ask an admin to invite you")).toBeVisible({ timeout: 60_000 });
    await inviteToNewTenant(EMAIL, "E2E Other");
    await signInThere(EMAIL, "&unverified");
    await openApp();
    await expect(page.getByText("not confirmed on the other website")).toBeVisible();
  });

  await test.step("one click, and there", async () => {
    await signInThere(EMAIL);
    await openApp();
    // A new person first says yes to the invitation, as always.
    await page.waitForURL(/\/welcome$/);
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Accept" }).click();
    // The development server builds each page the first time.
    await expect(page).toHaveURL(/\/dashboard$/, { timeout: 60_000 });
    await page.goto(OTHER);
    await openApp();
    await expect(page).toHaveURL(/\/dashboard\/settings$/, { timeout: 60_000 });
    await expect(page.getByText(EMAIL).first()).toBeVisible();
  });

  await test.step("signing out there ends it here", async () => {
    await page.goto(OTHER);
    await page.getByRole("link", { name: "Sign out" }).click();
    await expect(page.getByText("Signed out")).toBeVisible();
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });

  await test.step("the button on the sign-in page, and back to the page that was asked for", async () => {
    await signInThere(EMAIL);
    await page.goto("/dashboard/settings");
    await page.getByRole("link", { name: "Continue with Other website" }).click();
    await expect(page).toHaveURL(/\/dashboard\/settings$/);
  });

  await test.step("a stolen token opens nothing", async () => {
    // Someone else starts their own sign-in and puts the token of this person in it.
    const stranger = await playwright.request.newContext({ baseURL: "http://localhost:3000", maxRedirects: 0 });
    let stolen = "";
    page.on("request", (request) => {
      if (request.url().includes("/callback/sso")) stolen = new URL(request.url()).searchParams.get("code")!;
    });
    await page.goto(`${OTHER}/sign-out`);
    await signInThere(EMAIL);
    await openApp();
    await expect(page).toHaveURL(/\/dashboard\/settings$/);
    expect(stolen).not.toBe("");
    const start = new URL((await stranger.get("/sso")).headers().location);
    const back = await stranger.get(`/api/auth/callback/sso?${new URLSearchParams({ code: stolen, state: start.searchParams.get("state")! })}`);
    expect(back.headers().location).toMatch(/^\/login\?error=/);
    await stranger.dispose();
  });

  await test.step("never as a super admin", async () => {
    await page.goto(`${OTHER}/sign-out`);
    await makeSuperAdmin(EMAIL);
    await signInThere(EMAIL);
    await openApp();
    await expect(page.getByText("Super admins sign in with their password")).toBeVisible();
  });
});
