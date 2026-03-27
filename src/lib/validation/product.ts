import { z } from "zod";
import type { Prisma } from "@/generated/prisma";

export const productSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
});

export type ProductInput = z.infer<typeof productSchema>;
export type Product = Prisma.ProductGetPayload<Record<string, never>>;
