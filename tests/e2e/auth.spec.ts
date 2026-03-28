import { test, expect } from "@playwright/test";
import { markUserEmailVerified } from "./mark-user-email-verified";

const TEST_EMAIL = `test-${Date.now()}@example.com`;
const TEST_PASSWORD = "password123";

// Run tests in this file serially because they depend on the same test user being created in the signup test
test.describe.configure({ mode: "serial" });

test.describe("Auth and Authorization flows", () => {
  test("signup sets session and lands on verify-email with resend", async ({ page }) => {
    await page.goto("/signup");

    await page.getByLabel("Email").fill(TEST_EMAIL);
    await page.getByLabel("Password").fill(TEST_PASSWORD);
    await page.getByRole("button", { name: "Create account" }).click();

    await expect(page).toHaveURL(/\/verify-email/);
    await expect(page.getByText(/check your email/i)).toBeVisible();
    await expect(page.getByText(TEST_EMAIL)).toBeVisible();

    const resendButton = page.getByRole("button", { name: /resend email/i });
    await expect(resendButton).toBeVisible();

    await resendButton.click();
    await expect(page.getByText(/verification email sent/i)).toBeVisible();
  });

  test("login with valid credentials redirects unverified user to verify-email", async ({
    page,
  }) => {
    await page.goto("/login");

    await page.getByLabel("Email").fill(TEST_EMAIL);
    await page.getByLabel("Password").fill(TEST_PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL(/\/verify-email/);
    await expect(page.getByText(/check your email/i)).toBeVisible();
  });

  test("login with invalid credentials shows error", async ({ page }) => {
    await page.goto("/login");

    await page.getByLabel("Email").fill("invalid@example.com");
    await page.getByLabel("Password").fill("wrongpassword");
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText(/invalid email or password/i)).toBeVisible();
  });

  test("unauthenticated user is redirected to login from protected route", async ({
    page,
  }) => {
    await page.context().clearCookies();
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);

    await page.goto("/dashboard/settings");
    await expect(page).toHaveURL(/\/login/);

    await page.goto("/dashboard/example-features/products");
    await expect(page).toHaveURL(/\/login/);
  });

  test("authenticated user (role: user) is forbidden from editor-only routes", async ({
    page,
  }) => {
    await markUserEmailVerified(TEST_EMAIL);
    await page.context().clearCookies();

    await page.goto("/login");
    await page.getByLabel("Email").fill(TEST_EMAIL);
    await page.getByLabel("Password").fill(TEST_PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL(/\/dashboard/);

    await page.goto("/dashboard/example-features/samples/editor-only");

    await expect(page).toHaveURL(/\/dashboard\?error=forbidden/);
  });

  test("authenticated user can access standard routes", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(TEST_EMAIL);
    await page.getByLabel("Password").fill(TEST_PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL(/\/dashboard/);

    await page.goto("/dashboard/example-features/samples/any-user");
    await expect(page.getByRole("heading", { name: /any user/i })).toBeVisible();
  });

  test("logout clears session and redirects to login", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(TEST_EMAIL);
    await page.getByLabel("Password").fill(TEST_PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL(/\/dashboard/);

    await page.getByTestId("user-menu-trigger").click();
    await page.getByRole("menuitem", { name: /sign out/i }).click();

    await expect(page).toHaveURL(/\/login/);
  });
});
