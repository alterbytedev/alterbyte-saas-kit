import { z } from "zod";
import type { Prisma } from "@/generated/prisma";

export const customerSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  city: z.string().min(1, "City is required"),
  companyName: z.string().min(1, "Company name is required"),
});

export type CustomerInput = z.infer<typeof customerSchema>;
export type Customer = Prisma.CustomerGetPayload<Record<string, never>>;
