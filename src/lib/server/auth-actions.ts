"use server";

import {
  getPathAfterLogin,
  RESET_PASSWORD_PATH,
  TWO_FACTOR_PATH,
  VERIFY_EMAIL_PATH,
} from "@/config/auth-paths";
import { auth } from "./better-auth";
import { AFTER_VERIFY_URL } from "./account-links";
import { getAuthUser, requireAuth } from "./auth";
import { isEmailReady } from "./email";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import {
  changePasswordSchema,
  forgotPasswordRequestSchema,
  loginSchema,
  resetPasswordWithTokenSchema,
  signupSchema,
  twoFactorCodeSchema,
} from "@/lib/validation/user";
import { isSignupAllowed } from "./services/tenancy.service";
import { isForgotPasswordEnabled } from "./site-config";
import { env } from "@/config/env";
import { MAX_NAME, SIGNUP_CLOSED } from "@/lib/validation/user";
import { fieldError, parseForm, type ActionResult } from "@/lib/forms";
import { reportError } from "./report-error";
import { notify, PASSWORD_CHANGED } from "./services/notification.service";
import { APIError } from "better-auth";

/**
 * The text to show for a failed call. Only Better Auth writes messages that are
 * meant for people; everything else goes to the error log.
 */
async function explain(error: unknown, fallback: string): Promise<string> {
  if (error instanceof APIError && error.statusCode < 500) return error.message || fallback;
  await reportError(error, "auth");
  return `${fallback} Try again in a moment.`;
}

export async function signup(formData: FormData): Promise<ActionResult> {
  const parsed = parseForm(signupSchema, formData);
  if (!parsed.success) return parsed;

  const { email, password } = parsed.data;
  if (!(await isSignupAllowed(email))) return fieldError("email", SIGNUP_CLOSED);
  const name = email.split("@")[0].slice(0, MAX_NAME) || "User";

  try {
    await auth.api.signUpEmail({
      body: {
        name,
        email,
        password,
        callbackURL: AFTER_VERIFY_URL,
      },
      headers: await headers(),
    });
  } catch (e) {
    const message = await explain(e, "Could not create your account.");
    return /already|exists|registered/i.test(message)
      ? fieldError("email", "This email already has an account")
      : { error: message };
  }

  const user = await getAuthUser();
  if (user && !user.emailVerified) {
    redirect(VERIFY_EMAIL_PATH);
  }
  redirect("/dashboard");
}

export async function resendVerificationEmail(): Promise<ActionResult> {
  const user = await requireAuth();
  if (user.emailVerified) {
    return { error: "Email already verified" };
  }
  if (!isEmailReady) return { error: "This site cannot send email yet. Ask an administrator." };

  try {
    await auth.api.sendVerificationEmail({
      body: {
        email: user.email,
        callbackURL: AFTER_VERIFY_URL,
      },
      headers: await headers(),
    });
  } catch (e) {
    return { error: await explain(e, "Could not send the email.") };
  }

  return { success: true };
}

export async function login(formData: FormData): Promise<ActionResult> {
  const parsed = parseForm(loginSchema, formData);
  if (!parsed.success) return parsed;

  const { email, password, callbackUrl } = parsed.data;

  let result: Awaited<ReturnType<typeof auth.api.signInEmail>>;
  try {
    result = await auth.api.signInEmail({
      body: {
        email,
        password,
      },
      headers: await headers(),
    });
  } catch (e) {
    if (e instanceof APIError && e.statusCode === 401) {
      return { error: "Invalid email or password" };
    }
    return { error: await explain(e, "Could not sign you in.") };
  }

  // The password is right, but the second step is not done yet: its cookie is already set.
  if ("twoFactorRedirect" in result && result.twoFactorRedirect) {
    redirect(`${TWO_FACTOR_PATH}?${new URLSearchParams(callbackUrl ? { callbackUrl } : {})}`);
  }

  const user = await getAuthUser();
  if (user && !user.emailVerified) {
    redirect(VERIFY_EMAIL_PATH);
  }
  redirect(getPathAfterLogin(callbackUrl));
}

/** The second step: an app code, or else a backup code. Only someone who passed the password gets here. */
export async function verifyTwoFactor(formData: FormData): Promise<ActionResult> {
  const parsed = parseForm(twoFactorCodeSchema, formData);
  if (!parsed.success) return parsed;

  const { code, callbackUrl } = parsed.data;
  const headerList = await headers();
  try {
    // One check per try: each wrong one counts for the lock of the account.
    if (/^\d{6}$/.test(code)) await auth.api.verifyTOTP({ body: { code }, headers: headerList });
    else await auth.api.verifyBackupCode({ body: { code }, headers: headerList });
  } catch (e) {
    if (e instanceof APIError && e.statusCode < 500) return { error: e.message || "That code is not right" };
    return { error: await explain(e, "Could not check the code.") };
  }

  redirect(getPathAfterLogin(callbackUrl));
}

/** An action and not a call to /api/auth, which only accepts the one address in APP_URL. */
export async function signOut(): Promise<void> {
  await auth.api.signOut({ headers: await headers() });
  redirect("/login");
}

export async function changePassword(formData: FormData): Promise<ActionResult> {
  const user = await requireAuth();

  const parsed = parseForm(changePasswordSchema, formData);
  if (!parsed.success) return parsed;

  try {
    await auth.api.changePassword({
      body: {
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
        revokeOtherSessions: true,
      },
      headers: await headers(),
    });
  } catch (e) {
    const message = await explain(e, "Could not change your password.");
    return /incorrect|invalid password/i.test(message)
      ? fieldError("currentPassword", "This is not your current password")
      : { error: message };
  }

  await notify([user.id], PASSWORD_CHANGED);
  revalidatePath("/dashboard/settings");
  return { success: true };
}

export async function requestPasswordReset(formData: FormData): Promise<ActionResult> {
  const parsed = parseForm(forgotPasswordRequestSchema, formData);
  if (!parsed.success) return parsed;

  const forgotAllowed = await isForgotPasswordEnabled();
  if (!forgotAllowed) {
    return { success: true };
  }

  try {
    await auth.api.requestPasswordReset({
      body: {
        email: parsed.data.email,
        redirectTo: `${env.APP_URL}${RESET_PASSWORD_PATH}`,
      },
      headers: await headers(),
    });
  } catch (e) {
    return { error: await explain(e, "Could not send the email.") };
  }

  return { success: true };
}

export async function resetPasswordWithToken(formData: FormData): Promise<ActionResult> {
  const parsed = parseForm(resetPasswordWithTokenSchema, formData);
  if (!parsed.success) return parsed;

  try {
    await auth.api.resetPassword({
      body: {
        newPassword: parsed.data.newPassword,
        token: parsed.data.token,
      },
      headers: await headers(),
    });
  } catch (e) {
    const msg = await explain(e, "Could not change your password.");
    if (/invalid|expired|token/i.test(msg)) {
      return {
        error:
          "This reset link is invalid or has expired. Request a new one from the forgot password page.",
      };
    }
    return { error: msg };
  }

  redirect("/login?reset=success");
}
