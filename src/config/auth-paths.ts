/** Public routes for auth flows (safe for client or server imports). */
export const VERIFY_EMAIL_PATH = "/verify-email" as const;
export const RESET_PASSWORD_PATH = "/reset-password" as const;
/** The page that was asked for. The middleware sets it, also over one that a visitor sends. */
export const PATH_HEADER = "x-asked-path" as const;
/** Where someone without a tenant makes or joins one. */
export const WELCOME_PATH = "/welcome" as const;

/** Starts signing in through another website, or goes on when someone is signed in. Links on that website go here. */
export const SSO_PATH = "/sso" as const;

/** Why the other website could not let someone in, by the code in the address. */
export const SSO_ERRORS: Readonly<Record<string, string>> = {
  sso_email: "Your email address is not confirmed on the other website. Confirm it there and try again.",
  sso_closed: "You do not have an account here yet. Ask an admin to invite you, then try again.",
  sso_super_admin: "Super admins sign in with their password.",
  account_not_linked: "There is an account with your email address that was never confirmed. Sign in with its password and confirm it first.",
};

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

/** The second step at sign-in, for accounts that added one. */
export const TWO_FACTOR_PATH = "/login/two-factor" as const;
