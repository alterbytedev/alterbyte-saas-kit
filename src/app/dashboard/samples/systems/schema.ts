import { z } from "zod";

export const amountsSchema = z.object({
  amounts: z
    .string()
    .trim()
    .min(1, "Enter some numbers")
    .max(2000)
    .transform((text) => text.split(/[\s,;]+/).filter(Boolean).map(Number))
    .refine((numbers) => numbers.every(Number.isFinite), "Use numbers, with a comma between them"),
});

/** What `/summary` of the Python service answers. */
export const summarySchema = z.object({ count: z.number(), average: z.number(), median: z.number(), spread: z.number() });
export type Summary = z.infer<typeof summarySchema>;
