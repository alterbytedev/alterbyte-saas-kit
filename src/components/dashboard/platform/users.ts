import type { FromApi, UserSummary } from "@/lib/types";
import { TENANT_ROLE_LABELS, type TenantRole } from "@/lib/rbac";

/** Address of the user list below `/api`, for the table and for whatever changes a user. */
export const USERS = "platform/users";

export type UserRow = FromApi<UserSummary>;

/** The role in their tenant, or undefined without one. */
export const getRoleLabel = ({ membership }: Pick<UserSummary, "membership">): string | undefined =>
  membership ? TENANT_ROLE_LABELS[membership.role as TenantRole] : undefined;
