import { z } from "zod";
import { dynamicRoleSchema } from "./role";

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address");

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
});

export const signupSchema = z.object({ email: emailSchema, password: newPasswordSchema });

export const addUserSchema = signupSchema.extend({ role: dynamicRoleSchema });

export const updateUserRoleSchema = z.object({ role: dynamicRoleSchema });

export const changePasswordSchema = z
  .object({ currentPassword: z.string().min(1, "Enter your current password"), ...passwordPair })
  .refine(samePasswords, notTheSame);

export const adminUpdatePasswordSchema = z.object({ newPassword: newPasswordSchema });

export const forgotPasswordRequestSchema = z.object({ email: emailSchema });

export const resetPasswordWithTokenSchema = z
  .object({ token: z.string().min(1, "This reset link is invalid or has expired"), ...passwordPair })
  .refine(samePasswords, notTheSame);
