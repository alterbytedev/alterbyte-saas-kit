import { z } from "zod";
import { WORKSPACE_ROLES } from "@/lib/workspace-roles";
import { emailSchema } from "./user";

export const workspaceNameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Use at least 2 characters")
    .max(60, "Use at most 60 characters")
    // The name is in the emails we send, so it must not carry a link.
    .regex(/^[^/<>]*$/, "Leave out / < and >"),
});

export const inviteSchema = z.object({
  email: emailSchema,
  role: z.enum(["admin", "member"], "Choose a role"),
});

export const memberRoleSchema = z.object({ role: z.enum(WORKSPACE_ROLES, "Choose a role") });
