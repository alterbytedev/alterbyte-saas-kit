import type { Prisma } from "@/generated/prisma";

export type Product = Prisma.ProductGetPayload<Record<string, never>>;
export type Customer = Prisma.CustomerGetPayload<Record<string, never>>;
export type SiteConfig = Prisma.SiteConfigGetPayload<Record<string, never>>;
export type UserSummary = Prisma.UserGetPayload<{
  select: { id: true; email: true; role: true };
}>;
