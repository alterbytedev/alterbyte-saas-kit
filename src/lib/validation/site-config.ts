import { z } from "zod";

export const updateSiteConfigSchema = z.object({
  signupEnabled: z.boolean(),
  forgotPasswordEnabled: z.boolean(),
});

export type UpdateSiteConfigInput = z.infer<typeof updateSiteConfigSchema>;
