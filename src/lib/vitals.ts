import { z } from "zod";

/**
 * One measurement of how fast a page felt for one visitor. Only the name of the measurement, its value,
 * its rating and the path (without the query string) are sent: no address, no cookie, no id.
 */
export const vitalSchema = z.object({
  name: z.enum(["CLS", "FCP", "INP", "LCP", "TTFB"], "Unknown measurement"),
  value: z.number().finite().min(0).max(600_000),
  rating: z.enum(["good", "needs-improvement", "poor"], "Unknown rating"),
  path: z.string().max(200).startsWith("/", "The path starts with /"),
});

/** One page sends all its measurements together, when the person leaves it. */
export const vitalsSchema = z.array(vitalSchema).min(1).max(20);

export type Vital = z.infer<typeof vitalSchema>;
