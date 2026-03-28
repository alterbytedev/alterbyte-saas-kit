import "server-only";

import { prisma } from "../prisma";
import { randomBytes } from "node:crypto";
import { sendVerificationEmail } from "../email";

const TOKEN_EXPIRATION_HOURS = 2;

export async function createEmailVerificationToken(userId: string) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + TOKEN_EXPIRATION_HOURS * 60 * 60 * 1000);

  // Delete existing tokens for this user to prevent spam/confusion
  await prisma.emailVerificationToken.deleteMany({
    where: { userId },
  });

  return await prisma.emailVerificationToken.create({
    data: {
      userId,
      token,
      expiresAt,
    },
  });
}

export async function sendUserVerificationEmail(userId: string, email: string) {
  const { token } = await createEmailVerificationToken(userId);
  await sendVerificationEmail(email, token);
}

export async function verifyEmailToken(token: string) {
  const verificationToken = await prisma.emailVerificationToken.findUnique({
    where: { token },
  });

  if (!verificationToken || verificationToken.expiresAt < new Date()) {
    return { error: "Invalid or expired token" };
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: verificationToken.userId },
      data: { emailVerified: true },
    }),
    prisma.emailVerificationToken.delete({
      where: { token },
    }),
  ]);

  return { success: true };
}
