"use server";

import {
  RESET_PASSWORD_PATH,
  VERIFY_EMAIL_PATH,
} from "@/config/auth-paths";
import { auth } from "./better-auth";
import { getAuthUser, requireAuth } from "./auth";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import {
  changePasswordSchema,
  forgotPasswordRequestSchema,
  loginSchema,
  resetPasswordWithTokenSchema,
  signupSchema,
} from "@/lib/validation/user";
import { isForgotPasswordEnabled, isSignupEnabled } from "./site-config";
import { checkAuthRateLimit } from "./rate-limit";
import { env } from "@/config/env";
import { APIError } from "better-auth";

export type ActionResult = { error?: string; success?: boolean } | void;

function actionErrorFromUnknown(e: unknown, fallback: string): string {
  if (e instanceof APIError) {
    return e.message || fallback;
  }
  if (e instanceof Error) {
    return e.message || fallback;
  }
  return fallback;
}

export async function signup(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const rateLimitResult = await checkAuthRateLimit("signup");
  if (rateLimitResult.error) return { error: rateLimitResult.error };

  const signupAllowed = await isSignupEnabled();
  if (!signupAllowed) {
    return { error: "Signup is currently disabled" };
  }

  const parsed = signupSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const { email, password } = parsed.data;
  const normalizedEmail = email.toLowerCase().trim();
  const name = normalizedEmail.split("@")[0] || "User";

  try {
    await auth.api.signUpEmail({
      body: {
        name,
        email: normalizedEmail,
        password,
      },
      headers: await headers(),
    });
  } catch (e) {
    const msg = actionErrorFromUnknown(e, "Failed to sign up");
    if (/already|exists|registered/i.test(msg)) {
      return { error: "Email already registered" };
    }
    return { error: msg };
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

  const rateLimitResult = await checkAuthRateLimit("resend-email");
  if (rateLimitResult.error) return { error: rateLimitResult.error };

  try {
    await auth.api.sendVerificationEmail({
      body: {
        email: user.email,
        callbackURL: `${env.APP_URL}/dashboard`,
      },
      headers: await headers(),
    });
  } catch (e) {
    return { error: actionErrorFromUnknown(e, "Failed to send verification email") };
  }

  return { success: true };
}

export async function login(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const rateLimitResult = await checkAuthRateLimit("login");
  if (rateLimitResult.error) return { error: rateLimitResult.error };

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const { email, password } = parsed.data;
  const normalizedEmail = email.toLowerCase().trim();

  try {
    await auth.api.signInEmail({
      body: {
        email: normalizedEmail,
        password,
      },
      headers: await headers(),
    });
  } catch {
    return { error: "Invalid email or password" };
  }

  const user = await getAuthUser();
  if (user && !user.emailVerified) {
    redirect(VERIFY_EMAIL_PATH);
  }
  redirect("/dashboard");
}

export async function changePassword(
  _prev: unknown,
  formData: FormData
): Promise<ActionResult> {
  await requireAuth();

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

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
    const msg = actionErrorFromUnknown(e, "Failed to change password");
    if (/current|incorrect|invalid password/i.test(msg)) {
      return { error: "Current password is incorrect" };
    }
    return { error: msg };
  }

  revalidatePath("/dashboard/settings");
  return { success: true };
}

export async function requestPasswordReset(
  _prev: unknown,
  formData: FormData
): Promise<ActionResult> {
  const rateLimitResult = await checkAuthRateLimit("forgot-password");
  if (rateLimitResult.error) return { error: rateLimitResult.error };

  const parsed = forgotPasswordRequestSchema.safeParse({
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const forgotAllowed = await isForgotPasswordEnabled();
  if (!forgotAllowed) {
    return { success: true };
  }

  const normalizedEmail = parsed.data.email.toLowerCase().trim();

  try {
    await auth.api.requestPasswordReset({
      body: {
        email: normalizedEmail,
        redirectTo: `${env.APP_URL}${RESET_PASSWORD_PATH}`,
      },
      headers: await headers(),
    });
  } catch (e) {
    return { error: actionErrorFromUnknown(e, "Failed to send reset email") };
  }

  return { success: true };
}

export async function resetPasswordWithToken(
  _prev: unknown,
  formData: FormData
): Promise<ActionResult> {
  const parsed = resetPasswordWithTokenSchema.safeParse({
    token: formData.get("token"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  try {
    await auth.api.resetPassword({
      body: {
        newPassword: parsed.data.newPassword,
        token: parsed.data.token,
      },
      headers: await headers(),
    });
  } catch (e) {
    const msg = actionErrorFromUnknown(e, "Failed to reset password");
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
