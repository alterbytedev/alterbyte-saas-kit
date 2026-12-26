import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address");

/** Longest name of a person. Also checked in better-auth.ts, for calls without a form. */
export const MAX_NAME = 100;

/** For a password that is being chosen. The upper limit is the one of Better Auth. */
const newPasswordSchema = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(128, "Use at most 128 characters");

const passwordPair = {
  newPassword: newPasswordSchema,
  confirmPassword: z.string().min(1, "Type the new password again"),
};
const samePasswords = (data: { newPassword: string; confirmPassword: string }) =>
  data.newPassword === data.confirmPassword;
const notTheSame = { message: "The passwords are not the same", path: ["confirmPassword"] };

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password"),
  callbackUrl: z.string().optional(),
});

export const signupSchema = z.object({ email: emailSchema, password: newPasswordSchema });

/** The same answer from the form and from /api/auth. */
export const SIGNUP_CLOSED = "Sign-up is closed. You can only use an email address that was invited.";

export const addUserSchema = z.object({ email: emailSchema });

export const changePasswordSchema = z
  .object({ currentPassword: z.string().min(1, "Enter your current password"), ...passwordPair })
  .refine(samePasswords, notTheSame);

export const forgotPasswordRequestSchema = z.object({ email: emailSchema });

export const resetPasswordWithTokenSchema = z
  .object({ token: z.string().min(1, "This reset link is invalid or has expired"), ...passwordPair })
  .refine(samePasswords, notTheSame);

/** The second step at sign-in: an app code, or one of the backup codes. */
export const twoFactorCodeSchema = z.object({
  code: z.string().trim().min(6, "Enter the code from your app or a backup code").max(32),
  callbackUrl: z.string().optional(),
});

/** Asks for the password before the second step is turned on or off. */
export const passwordConfirmSchema = z.object({
  password: z.string().min(1, "Enter your password"),
});

export const passkeyNameSchema = z.object({
  name: z.string().trim().max(60, "Use at most 60 characters").optional(),
});
