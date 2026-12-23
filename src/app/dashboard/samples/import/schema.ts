import { z } from "zod";

/** One row of the file. Cells are text, so numbers are converted here. */
export const customerSchema = z.object({
  name: z.string("Enter a name").max(80, "Use at most 80 characters"),
  email: z.email("Enter a valid email address"),
  city: z.string().optional(),
  creditLimit: z.coerce.number("Enter a number, such as 5000").int("Leave out cents").min(0, "Enter 0 or more").optional(),
});

export type Customer = z.infer<typeof customerSchema>;
