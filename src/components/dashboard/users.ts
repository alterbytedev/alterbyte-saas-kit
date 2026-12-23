import type { FromApi, UserSummary } from "@/lib/types";

/** Address of the user list below `/api`, for the table and for whatever changes a user. */
export const USERS = "admin/users";

export type UserRow = FromApi<UserSummary>;
