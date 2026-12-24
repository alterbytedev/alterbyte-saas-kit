import type { TenantWords } from "@/lib/tenant-words";
import type { FromApi, UserSummary } from "@/lib/types";
import type { TenantRole } from "@/lib/rbac";

/** Address of the user list below `/api`, for the table and for whatever changes a user. */
export const USERS = "platform/users";

export type UserRow = FromApi<UserSummary>;

/** The name of their role, or undefined for someone who was not added to a tenant. */
export function getRoleLabel(user: Pick<UserSummary, "membership" | "superAdmin">, words: TenantWords): string | undefined {
  if (user.superAdmin) return words.roles["super-admin"];
  return user.membership ? words.roles[user.membership.role as TenantRole] : undefined;
}
