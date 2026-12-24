import type { Prisma } from "@/generated/prisma";
import type { Rank, TenantRole } from "@/lib/rbac";

export type SiteConfig = Prisma.SiteConfigGetPayload<Record<string, never>>;
export type UserSummary = Prisma.UserGetPayload<{
  select: {
    id: true;
    name: true;
    email: true;
    superAdmin: true;
    emailVerified: true;
    createdAt: true;
    updatedAt: true;
    membership: { select: { role: true; tenant: { select: { name: true } } } };
  };
}>;

/** Figures and newest accounts shown on the dashboard overview. */
export interface UserOverview {
  total: number;
  pending: number;
  /** Accounts created in the last 30 days. */
  recent: number;
  tenants: number;
  /** How many people there are of each. One that nobody has is missing or 0. */
  ranks: Partial<Record<Rank, number>>;
  newest: UserSummary[];
}

/** One line of the error list. Built by `listErrorPage`, shown by `ErrorTable`. */
export interface ErrorIssueRow {
  id: string;
  name: string;
  message: string;
  location: string | null;
  route: string | null;
  count: number;
  lastSeenAt: Date;
  resolved: boolean;
}

export type BackgroundTaskStatus = "running" | "paused" | "succeeded" | "failed" | "cancelled";

/** One line of `TaskList`. Built by `listTasks`. */
export interface BackgroundTaskRow {
  id: string;
  title: string;
  status: BackgroundTaskStatus;
  done: number;
  total: number;
  error: string | null;
  /** False for work of another system. */
  canPause: boolean;
  createdAt: Date;
}

/** The tenant that a request works in, with the role of the person in it. */
export interface ActiveTenant {
  id: string;
  name: string;
  role: TenantRole;
  /** The role, or "super-admin". Show this one, and ask it who may be managed. */
  rank: Rank;
}

export interface TenantMemberRow {
  id: string;
  name: string;
  email: string;
  role: TenantRole;
  rank: Rank;
}

/** An invitation as the invited person sees it. */
export interface InviteForMe {
  id: string;
  role: TenantRole;
  tenantName: string;
}

/** One tenant as a super admin sees it. */
export interface TenantRow {
  id: string;
  name: string;
  createdAt: Date;
  memberCount: number;
  admins: string[];
  /** Open invitations for an admin. */
  invitedAdmins: string[];
}

/** One line under the bell. */
export interface NotificationRow {
  id: string;
  title: string;
  text: string | null;
  href: string | null;
  isRead: boolean;
  createdAt: Date;
}

/** The same record as the browser gets it from an API route: JSON has no dates. */
export type FromApi<T> = { [Key in keyof T]: T[Key] extends Date ? string : T[Key] };
