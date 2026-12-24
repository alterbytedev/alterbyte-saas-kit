import type { TenantWords } from "@/lib/tenant-words";
import type { FromApi, UserSummary } from "@/lib/types";
import type { TenantRole } from "@/lib/rbac";

/** Address of the user list below `/api`, for the table and for whatever changes a user. */
export const USERS = "platform/users";

export type UserRow = FromApi<UserSummary>;

/** The name of their role, or undefined for someone who is not in a tenant. */
export const getRoleLabel = ({ membership }: Pick<UserSummary, "membership">, words: TenantWords): string | undefined =>
  membership ? words.roles[membership.role as TenantRole] : undefined;
