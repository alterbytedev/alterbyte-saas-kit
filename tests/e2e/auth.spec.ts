/**
 * Serial auth flows share one user (TEST_EMAIL). Requires DATABASE_URL.
 * If Playwright reuses an already running dev server (`reuseExistingServer`), use
 * `npm run dev:e2e` (or `E2E_SKIP_AUTH_RATE_LIMIT=1 npm run dev`) so auth rate limits
 * do not block signup/login. When Playwright starts Next itself, playwright.config
 * injects that env for you.
 */
import { test, expect } from "@playwright/test";
import { markUserEmailVerified } from "./mark-user-email-verified";
import {
  expectLoggedInDashboard,
  expectLoggedInVerifyEmail,
  expectNoSessionForProtectedRoutes,
  signOutViaNavbar,
  submitLogin,
  submitSignup,
} from "./auth-helpers";

const TEST_EMAIL = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 10)}@example.com`;
const TEST_PASSWORD = "password123";

test.describe.configure({ mode: "serial", timeout: 120_000 });

test.describe("Auth and Authorization flows", () => {
  test("signup sets session and lands on verify-email; resend succeeds or is rate-limited", async ({
    page,
  }) => {
    await submitSignup(page, TEST_EMAIL, TEST_PASSWORD);
    await expect(page.getByText(/check your email/i)).toBeVisible();
    await expect(page.getByText(TEST_EMAIL)).toBeVisible();

    const resendButton = page.getByRole("button", { name: /resend email/i });
    await expect(resendButton).toBeVisible();
    await resendButton.click();

    await expect(
      page.getByText(/verification email sent|too many attempts/i)
    ).toBeVisible({ timeout: 25_000 });
  });

  test("login with valid credentials redirects unverified user to verify-email", async ({
    page,
  }) => {
    await page.context().clearCookies();
    await submitLogin(page, TEST_EMAIL, TEST_PASSWORD);
    await expectLoggedInVerifyEmail(page);
    await expect(page.getByText(/check your email/i)).toBeVisible();
  });

  test("login with invalid credentials shows error", async ({ page }) => {
    await page.context().clearCookies();

    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await page.getByLabel("Email").fill("invalid@example.com");
    await page.getByLabel("Password").fill("wrongpassword");
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText(/invalid email or password/i)).toBeVisible({
      timeout: 15_000,
    });
  });

  test("unauthenticated user is redirected to login from protected route", async ({
    page,
  }) => {
    await page.context().clearCookies();
    await expectNoSessionForProtectedRoutes(page);

    await page.goto("/dashboard/example-features/products", {
      waitUntil: "domcontentloaded",
    });
    await expect(page).toHaveURL(/\/login/);
  });

  test("authenticated user (role: user) is forbidden from editor-only routes", async ({
    page,
  }) => {
    await markUserEmailVerified(TEST_EMAIL);
    await page.context().clearCookies();

    await submitLogin(page, TEST_EMAIL, TEST_PASSWORD);
    await expectLoggedInDashboard(page);

    await page.goto("/dashboard/example-features/samples/editor-only", {
      waitUntil: "domcontentloaded",
    });

    await expect(page).toHaveURL(/\/dashboard\?error=forbidden/);
  });

  test("authenticated user can access standard routes", async ({ page }) => {
    await submitLogin(page, TEST_EMAIL, TEST_PASSWORD);
    await expectLoggedInDashboard(page);

    await page.goto("/dashboard/example-features/samples/any-user", {
      waitUntil: "domcontentloaded",
    });
    await expect(page.getByRole("heading", { name: /any user/i })).toBeVisible();
  });

  test("logout clears session, lands on login, and protected routes require auth", async ({
    page,
  }) => {
    await submitLogin(page, TEST_EMAIL, TEST_PASSWORD);
    await expectLoggedInDashboard(page);

    await signOutViaNavbar(page);

    await expect(page).toHaveURL(/\/login/, { timeout: 20_000 });

    await expectNoSessionForProtectedRoutes(page);

    await page.goto("/dashboard/example-features/products", {
      waitUntil: "domcontentloaded",
    });
    await expect(page).toHaveURL(/\/login/);
  });
});
