import "server-only";

import { randomBytes } from "node:crypto";
import { RESET_PASSWORD_PATH } from "@/config/auth-paths";
import { env } from "@/config/env";
import { auth } from "./better-auth";
import { sendPasswordResetEmail, sendWelcomeEmail } from "./email";

/** Where a verification link ends. `DashboardToasts` thanks the person there. */
export const AFTER_VERIFY_URL = `${env.APP_URL}/dashboard?verified=true`;

const HOUR = 60 * 60 * 1000;
export const WELCOME_DAYS = 7;

/**
 * The link of an email that an admin sends for someone else. The endpoint of
 * Better Auth is for the person: it counts attempts per visitor, and stops when
 * "Forgot password" is turned off. The link is the same, so `/api/auth` handles it.
 */
async function createPasswordLink(userId: string, validFor: number): Promise<string> {
  const { internalAdapter, baseURL } = await auth.$context;
  const token = randomBytes(24).toString("base64url");
  await internalAdapter.createVerificationValue({
    value: userId,
    identifier: `reset-password:${token}`,
    expiresAt: new Date(Date.now() + validFor),
  });
  const callback = encodeURIComponent(`${env.APP_URL}${RESET_PASSWORD_PATH}`);
  return `${baseURL}/reset-password/${token}?callbackURL=${callback}`;
}

/** False when the email did not go out. */
export async function sendResetLink(user: { id: string; email: string }): Promise<boolean> {
  return sendPasswordResetEmail(user.email, await createPasswordLink(user.id, HOUR));
}

/** For an account that an admin made: the person chooses the password. False when the email did not go out. */
export async function sendWelcomeLink(user: { id: string; email: string }): Promise<boolean> {
  return sendWelcomeEmail(user.email, await createPasswordLink(user.id, WELCOME_DAYS * 24 * HOUR));
}
