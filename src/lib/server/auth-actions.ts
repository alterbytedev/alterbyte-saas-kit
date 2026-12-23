"use server";

import {
  getPathAfterLogin,
  RESET_PASSWORD_PATH,
  VERIFY_EMAIL_PATH,
} from "@/config/auth-paths";
import { auth } from "./better-auth";
import { AFTER_VERIFY_URL } from "./account-links";
import { getAuthUser, requireAuth } from "./auth";
import { isEmailReady } from "./email";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import {
  changePasswordSchema,
  forgotPasswordRequestSchema,
  loginSchema,
  resetPasswordWithTokenSchema,
  signupSchema,
} from "@/lib/validation/user";
import { isForgotPasswordEnabled, isSignupEnabled } from "./site-config";
import { env } from "@/config/env";
import { SIGNED_IN_COOKIE } from "@/lib/workspace-roles";
import { MAX_NAME } from "@/lib/validation/user";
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
  const signupAllowed = await isSignupEnabled();
  if (!signupAllowed) {
    return { error: "Signup is currently disabled" };
  }

  const parsed = parseForm(signupSchema, formData);
  if (!parsed.success) return parsed;

  const { email, password } = parsed.data;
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

  try {
    await auth.api.signInEmail({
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

  // Read by the dashboard, to point at the workspace switcher once.
  (await cookies()).set(SIGNED_IN_COOKIE, "1", { sameSite: "lax", path: "/", maxAge: 10 * 60 });

  const user = await getAuthUser();
  if (user && !user.emailVerified) {
    redirect(VERIFY_EMAIL_PATH);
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
