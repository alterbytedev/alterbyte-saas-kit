import type { Prisma } from "@/generated/prisma";

export type SiteConfig = Prisma.SiteConfigGetPayload<Record<string, never>>;
export type UserSummary = Prisma.UserGetPayload<{
  select: { id: true; email: true; role: true };
}>;

export type RoleSummary = {
  id: string;
  name: string;
  label: string;
  isSystem: boolean;
  permissions: string[];
  userCount: number;
};
