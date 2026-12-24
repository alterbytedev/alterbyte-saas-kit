import { z } from "zod";
import { TENANT_ROLES } from "@/lib/rbac";
import { emailSchema } from "./user";

export const tenantNameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Use at least 2 characters")
    .max(60, "Use at most 60 characters")
    // The name is in the emails we send, so it must not carry a link.
    .regex(/^[^/<>]*$/, "Leave out / < and >"),
});

/** A new tenant starts with an invitation for its first admin. */
export const tenantSchema = tenantNameSchema.extend({ email: emailSchema });

export const tenantAdminSchema = z.object({ email: emailSchema });

export const inviteSchema = z.object({
  email: emailSchema,
  role: z.enum(TENANT_ROLES, "Choose a role"),
});

export const memberRoleSchema = z.object({ role: z.enum(TENANT_ROLES, "Choose a role") });
