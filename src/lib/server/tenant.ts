import "server-only";

import { cache } from "react";
import type { ActiveTenant } from "@/lib/types";
import { RuleError } from "./rules";
import { readTenantOf } from "./services/tenant.service";

/** The tenant of a person, or null before they joined one. Read once per request. */
export const findTenant = cache(readTenantOf);

/**
 * The tenant this request works in. Put its id in the `where` of every
 * query. There always is one after a guard that asks for a permission of a role;
 * only Overview and Account settings also open for a super admin without a tenant.
 */
export async function getActiveTenant(user: { id: string }): Promise<ActiveTenant> {
  const tenant = await findTenant(user.id);
  if (!tenant) throw new RuleError("You are not in a tenant.");
  return tenant;
}
