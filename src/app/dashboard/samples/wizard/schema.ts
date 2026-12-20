import { z } from "zod";

export const supplierSchema = z.object({
  company: z.string().trim().min(2, "Enter the company name."),
  email: z.email("Enter an email address like name@company.com."),
  country: z.string().min(1, "Choose a country."),
  taxId: z.string().trim().min(5, "Enter at least 5 characters."),
  terms: z.enum(["14", "30", "60"]),
  categories: z.array(z.string()).min(1, "Choose at least one category."),
});

export type Supplier = z.infer<typeof supplierSchema>;

export const steps: { label: string; fields: (keyof Supplier)[] }[] = [
  { label: "Company", fields: ["company", "email", "country"] },
  { label: "Payment", fields: ["taxId", "terms"] },
  { label: "Categories", fields: ["categories"] },
  { label: "Review", fields: [] },
];

export const countries = ["Germany", "India", "Indonesia", "Japan", "Singapore", "United States"];

export const terms = [
  { value: "14", label: "14 days", description: "For small, regular purchases" },
  { value: "30", label: "30 days", description: "Standard for most suppliers" },
  { value: "60", label: "60 days", description: "Needs approval from finance" },
] as const;

export const categories = [
  { value: "hardware", label: "Hardware" },
  { value: "software", label: "Software and licences" },
  { value: "services", label: "Professional services" },
  { value: "travel", label: "Travel" },
];
