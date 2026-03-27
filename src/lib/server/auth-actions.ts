"use server";

import { auth, requireAuth } from "./auth";
import { prisma } from "./prisma";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import * as argon2 from "argon2";
import { changePasswordSchema, loginSchema, signupSchema } from "@/lib/validation/user";
import { isSignupEnabled } from "./site-config";
import { checkAuthRateLimit } from "./rate-limit";

import { sendUserVerificationEmail } from "./services/email-verification.service";

export type ActionResult = { error?: string; success?: boolean } | void;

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

  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (existing) {
    return { error: "Email already registered" };
  }

  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
  });

  const userId = randomUUID();

  await prisma.user.create({
    data: {
      id: userId,
      email: normalizedEmail,
      role: "user",
      passwordHash,
      emailVerified: false,
    },
  });

  // Send verification email
  await sendUserVerificationEmail(userId, normalizedEmail);

  const session = await auth.createSession(userId, {});
  const sessionCookie = auth.createSessionCookie(session.id);
  (await cookies()).set(
    sessionCookie.name,
    sessionCookie.value,
    sessionCookie.attributes
  );

  redirect("/dashboard");
}

export async function resendVerificationEmail(): Promise<ActionResult> {
  const user = await requireAuth();
  if (user.emailVerified) {
    return { error: "Email already verified" };
  }

  // Rate limiting for resend
  const rateLimitResult = await checkAuthRateLimit("resend-email");
  if (rateLimitResult.error) return { error: rateLimitResult.error };

  await sendUserVerificationEmail(user.id, user.email);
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

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (!user) {
    return { error: "Invalid email or password" };
  }

  const validPassword = await argon2.verify(user.passwordHash, password);
  if (!validPassword) {
    return { error: "Invalid email or password" };
  }

  const session = await auth.createSession(user.id, {});
  const sessionCookie = auth.createSessionCookie(session.id);
  (await cookies()).set(
    sessionCookie.name,
    sessionCookie.value,
    sessionCookie.attributes
  );

  redirect("/dashboard");
}

export async function changePassword(
  _prev: unknown,
  formData: FormData
): Promise<ActionResult> {
  const user = await requireAuth();

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Invalid input" };
  }

  const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
  if (!dbUser) {
    return { error: "User not found" };
  }

  const validPassword = await argon2.verify(dbUser.passwordHash, parsed.data.currentPassword);
  if (!validPassword) {
    return { error: "Current password is incorrect" };
  }

  const passwordHash = await argon2.hash(parsed.data.newPassword, {
    type: argon2.argon2id,
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash },
  });

  // Invalidate all sessions so compromised sessions are logged out
  await auth.invalidateUserSessions(user.id);

  // Create fresh session so user stays logged in on current device
  const session = await auth.createSession(user.id, {});
  const sessionCookie = auth.createSessionCookie(session.id);
  (await cookies()).set(
    sessionCookie.name,
    sessionCookie.value,
    sessionCookie.attributes
  );

  revalidatePath("/dashboard/settings");
  return { success: true };
}
