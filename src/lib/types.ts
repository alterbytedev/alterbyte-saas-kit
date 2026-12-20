import type { Prisma } from "@/generated/prisma";

export type SiteConfig = Prisma.SiteConfigGetPayload<Record<string, never>>;
export type UserSummary = Prisma.UserGetPayload<{
  select: {
    id: true;
    name: true;
    email: true;
    role: true;
    emailVerified: true;
    createdAt: true;
    updatedAt: true;
  };
}>;

export type RoleSummary = {
  id: string;
  name: string;
  label: string;
  isSystem: boolean;
  permissions: string[];
  userCount: number;
};

/** Figures and newest accounts shown on the dashboard overview. */
export interface UserOverview {
  total: number;
  pending: number;
  /** Accounts created in the last 30 days. */
  recent: number;
  newest: UserSummary[];
}
