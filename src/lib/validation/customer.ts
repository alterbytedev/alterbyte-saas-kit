import { z } from "zod";
import type { BaseRecord } from "@refinedev/core";

export const customerSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  city: z.string().min(1, "City is required"),
  companyName: z.string().min(1, "Company name is required"),
});

export type CustomerInput = z.infer<typeof customerSchema>;

export interface Customer extends BaseRecord {
  id: string;
  name: string;
  email: string;
  city: string;
  companyName: string;
}
