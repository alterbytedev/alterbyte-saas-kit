import { test, expect } from "@playwright/test";

const TEST_EMAIL = `test-${Date.now()}@example.com`;
const TEST_PASSWORD = "password123";

// Run tests in this file serially because they depend on the same test user being created in the signup test
test.describe.configure({ mode: "serial" });

test.describe("Auth and Authorization flows", () => {
  test("signup redirects to dashboard, sets session, and shows verification banner", async ({
    page,
  }) => {
    await page.goto("/signup");

    await page.getByLabel("Email").fill(TEST_EMAIL);
    await page.getByLabel("Password").fill(TEST_PASSWORD);
    await page.getByRole("button", { name: "Create account" }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(
      page.getByRole("heading", { name: /overview/i })
    ).toBeVisible();

    // Verify email verification banner is visible for new unverified user
    await expect(
      page.getByText(/please verify your email address/i)
    ).toBeVisible();
    const resendButton = page.getByRole("button", { name: /resend email/i });
    await expect(resendButton).toBeVisible();

    // Test resend email button
    await resendButton.click();
    await expect(page.getByText(/verification email sent/i)).toBeVisible();
  });

  test("login with valid credentials redirects to dashboard", async ({ page }) => {
    await page.goto("/login");

    await page.getByLabel("Email").fill(TEST_EMAIL);
    await page.getByLabel("Password").fill(TEST_PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(
      page.getByRole("heading", { name: /overview/i })
    ).toBeVisible();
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
    // Login as a standard user (from previous signup)
    await page.goto("/login");
    await page.getByLabel("Email").fill(TEST_EMAIL);
    await page.getByLabel("Password").fill(TEST_PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL(/\/dashboard/);

    // Attempt to access editor-only sample (requires admin or editor)
    await page.goto("/dashboard/example-features/samples/editor-only");

    // Should be redirected back to dashboard with forbidden error
    await expect(page).toHaveURL(/\/dashboard\?error=forbidden/);
  });

  test("authenticated user can access standard routes", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(TEST_EMAIL);
    await page.getByLabel("Password").fill(TEST_PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL(/\/dashboard/);

    await page.goto("/dashboard/example-features/samples/any-user");
    // Heading says "Sample: Any User"
    await expect(
      page.getByRole("heading", { name: /any user/i })
    ).toBeVisible();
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
