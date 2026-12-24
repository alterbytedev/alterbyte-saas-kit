import { z } from "zod";
import { TENANT_ROLES } from "@/lib/rbac";

/** Sent by the Roles page, one value per permission: `tenant:manage=admin`. */
export const roleLevelsSchema = z.object({
  levels: z.array(
    z
      .string()
      .regex(new RegExp(`^[\\w:-]+=(${TENANT_ROLES.join("|")})$`), "Choose a role for every page")
      .transform((value) => {
        const [permission, role] = value.split("=");
        return { permission, role };
      })
  ),
});
