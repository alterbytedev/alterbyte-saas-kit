import { expect, type Page } from "@playwright/test";

const SIGN_IN = { name: "Sign in" as const };
const CREATE_ACCOUNT = { name: "Create account" as const };

async function readSignupFormError(page: Page): Promise<string | null> {
  const t = await page
    .locator("form .text-destructive")
    .first()
    .textContent()
    .catch(() => null);
  return t?.trim() || null;
}

const NAV_TIMEOUT_MS = 90_000;

/** Sign up and wait until the app navigates to the verify-email page. */
export async function submitSignup(
  page: Page,
  email: string,
  password: string
): Promise<void> {
  await page.goto("/signup", { waitUntil: "load", timeout: 60_000 });

  const urlAfterNav = page.url();
  if (!urlAfterNav.includes("/signup")) {
    throw new Error(
      `Expected to stay on /signup but got ${urlAfterNav}. Is signup disabled (redirect to login)?`
    );
  }

  const createBtn = page.getByRole("button", CREATE_ACCOUNT);
  await expect(createBtn).toBeVisible();
  await expect(createBtn).toBeEnabled();

  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);

  await createBtn.click();

  try {
    await expect(page).toHaveURL(/\/verify-email/, { timeout: NAV_TIMEOUT_MS });
  } catch {
    const err = await readSignupFormError(page);
    throw new Error(
      `Signup did not reach /verify-email (URL: ${page.url()}). ${err ? `Form error: ${err}` : "No inline form error — check DATABASE_URL, server logs, auth rate limits (run dev with E2E_SKIP_AUTH_RATE_LIMIT=1 when reusing a manual server), or let Playwright start the dev server (see playwright.config.ts)." }`
    );
  }
}

/** Navigate to login and submit credentials; waits until navigation to dashboard or verify-email. */
export async function submitLogin(
  page: Page,
  email: string,
  password: string
): Promise<void> {
  await page.goto("/login", { waitUntil: "load", timeout: 60_000 });

  const signInBtn = page.getByRole("button", SIGN_IN);
  await expect(signInBtn).toBeVisible();
  await expect(signInBtn).toBeEnabled();

  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);

  await signInBtn.click();

  try {
    await expect(page).toHaveURL(/\/(dashboard|verify-email)/, {
      timeout: NAV_TIMEOUT_MS,
    });
  } catch {
    const err = await page
      .locator("form .text-destructive")
      .first()
      .textContent()
      .catch(() => null);
    throw new Error(
      `Login did not reach dashboard or verify-email (URL: ${page.url()}). ${err ? `Form error: ${err.trim()}` : "No inline error text."}`
    );
  }
}

export async function expectLoggedInDashboard(page: Page): Promise<void> {
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 20_000 });
}

export async function expectLoggedInVerifyEmail(page: Page): Promise<void> {
  await expect(page).toHaveURL(/\/verify-email/, { timeout: 20_000 });
}

/**
 * Opens the user menu, signs out, and waits until Better Auth returns 200 for POST /api/auth/sign-out.
 */
export async function signOutViaNavbar(page: Page): Promise<void> {
  const signOutResponse = page.waitForResponse(
    (res) =>
      res.url().includes("/api/auth/sign-out") &&
      res.request().method() === "POST" &&
      res.status() === 200,
    { timeout: 25_000 }
  );

  await page.getByTestId("user-menu-trigger").click();
  await expect(page.getByRole("menuitem", { name: /sign out/i })).toBeVisible({
    timeout: 10_000,
  });
  await page.getByRole("menuitem", { name: /sign out/i }).click();
  await signOutResponse;
}

/**
 * Asserts the user has no valid session: hitting protected routes must land on login.
 */
export async function expectNoSessionForProtectedRoutes(page: Page): Promise<void> {
  for (const path of ["/dashboard", "/dashboard/settings"] as const) {
    await page.goto(path, { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/login/, { timeout: 25_000 });
  }
}
