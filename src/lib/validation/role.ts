import { z } from "zod";

/** Validates any role name including custom DB-created roles. */
export const dynamicRoleSchema = z
  .string()
  .min(1, "Enter a key")
  .max(50, "Use at most 50 characters")
  .regex(/^[a-z][a-z0-9_-]*$/, "Start with a lowercase letter, then use lowercase letters, numbers, - or _");

export const updateRoleSchema = z.object({
  label: z.string().trim().min(1, "Enter a label").max(100, "Use at most 100 characters"),
  permissions: z.array(z.string()),
});

export const createRoleSchema = updateRoleSchema.extend({ name: dynamicRoleSchema });
