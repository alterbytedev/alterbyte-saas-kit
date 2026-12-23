/** Public routes for auth flows (safe for client or server imports). */
export const VERIFY_EMAIL_PATH = "/verify-email" as const;
export const FORGOT_PASSWORD_PATH = "/forgot-password" as const;
export const RESET_PASSWORD_PATH = "/reset-password" as const;

/**
 * Where to go after signing in. Anyone can put an address in the link to the
 * sign-in page, so everything but a dashboard page becomes the overview.
 */
export function getPathAfterLogin(callbackUrl: string | undefined): string {
  const base = "http://localhost";
  if (callbackUrl && URL.canParse(callbackUrl, base)) {
    const { origin, pathname, search } = new URL(callbackUrl, base);
    if (origin === base && /^\/dashboard(\/|$)/.test(pathname)) return pathname + search;
  }
  return "/dashboard";
}
