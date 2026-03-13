import type { Prisma } from "@/generated/prisma";

export type Product = Prisma.ProductGetPayload<Prisma.ProductArgs>;
export type Customer = Prisma.CustomerGetPayload<Prisma.CustomerArgs>;
export type SiteConfig = Prisma.SiteConfigGetPayload<Prisma.SiteConfigArgs>;
export type UserSummary = Prisma.UserGetPayload<{
  select: { id: true; email: true; role: true };
}>;
