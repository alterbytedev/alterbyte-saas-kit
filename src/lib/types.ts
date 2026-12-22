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

/** One line of the error list. Built by `listErrorIssues`, shown by `ErrorTable`. */
export interface ErrorIssueRow {
  id: string;
  source: string;
  name: string;
  message: string;
  location: string | null;
  route: string | null;
  count: number;
  lastSeenAt: Date;
  resolved: boolean;
  /** What the search box also looks in: codes, addresses and people. */
  keywords: string;
}
