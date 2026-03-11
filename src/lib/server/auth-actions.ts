"use server";

import { auth } from "./auth";
import { prisma } from "./prisma";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import * as argon2 from "argon2";
import { loginSchema, signupSchema } from "@/lib/validation/user";
import { isSignupEnabled } from "./site-config";

export type ActionResult = { error: string } | void;

export async function signup(_prev: unknown, formData: FormData): Promise<ActionResult> {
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
    },
  });

  const session = await auth.createSession(userId, {});
  const sessionCookie = auth.createSessionCookie(session.id);
  (await cookies()).set(
    sessionCookie.name,
    sessionCookie.value,
    sessionCookie.attributes
  );

  redirect("/dashboard");
}

export async function login(_prev: unknown, formData: FormData): Promise<ActionResult> {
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
