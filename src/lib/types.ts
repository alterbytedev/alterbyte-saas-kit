import type { Prisma } from "@/generated/prisma";

export type Product = Prisma.ProductGetPayload<{}>;
export type Customer = Prisma.CustomerGetPayload<{}>;
export type SiteConfig = Prisma.SiteConfigGetPayload<{}>;
export type UserSummary = Prisma.UserGetPayload<{
  select: { id: true; email: true; role: true };
}>;
