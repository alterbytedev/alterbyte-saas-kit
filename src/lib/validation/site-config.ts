import { z } from "zod";

/** An admin is always chosen by a person, never given to whoever signs up. */
export const NEW_USER_ROLES = ["viewer", "operator"] as const;

export const updateSiteConfigSchema = z.object({
  signupEnabled: z.boolean(),
  forgotPasswordEnabled: z.boolean(),
  newUserRole: z.enum(NEW_USER_ROLES, "Choose a role"),
});
