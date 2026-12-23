import "server-only";

import { randomBytes } from "node:crypto";
import { createEmailVerificationToken } from "better-auth/api";
import { RESET_PASSWORD_PATH } from "@/config/auth-paths";
import { env } from "@/config/env";
import { auth } from "./better-auth";
import { sendPasswordResetEmail, sendVerificationEmailLink } from "./email";

/** Where a verification link ends. `DashboardToasts` thanks the person there. */
export const AFTER_VERIFY_URL = `${env.APP_URL}/dashboard?verified=true`;

const RESET_HOURS = 1;

/**
 * Emails that an admin sends for someone else. The endpoints of Better Auth are
 * for the person: they count attempts per visitor and compare the session. The
 * links are the same ones, so `/api/auth` handles them as usual.
 */
export async function sendVerificationLink(user: { id: string; email: string }): Promise<boolean> {
  const { secret, baseURL } = await auth.$context;
  const token = await createEmailVerificationToken(secret, user.email, undefined, undefined, { userId: user.id });
  const callback = encodeURIComponent(AFTER_VERIFY_URL);
  return sendVerificationEmailLink(user.email, `${baseURL}/verify-email?token=${token}&callbackURL=${callback}`);
}

/** Also works when "Forgot password" is turned off for the public. False when the email did not go out. */
export async function sendResetLink(user: { id: string; email: string }): Promise<boolean> {
  const { internalAdapter, baseURL } = await auth.$context;
  const token = randomBytes(24).toString("base64url");
  await internalAdapter.createVerificationValue({
    value: user.id,
    identifier: `reset-password:${token}`,
    expiresAt: new Date(Date.now() + RESET_HOURS * 60 * 60 * 1000),
  });
  const callback = encodeURIComponent(`${env.APP_URL}${RESET_PASSWORD_PATH}`);
  return sendPasswordResetEmail(user.email, `${baseURL}/reset-password/${token}?callbackURL=${callback}`);
}
