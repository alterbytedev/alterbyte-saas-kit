import { z } from "zod";

/** What a browser may send to the error log. Anyone can call it, so everything has a limit. */
export const browserErrorSchema = z.object({
  code: z.string().regex(/^[0-9a-f]{8}$/),
  name: z.string().max(100),
  message: z.string().max(2000),
  stack: z.string().max(8000),
  path: z.string().max(500),
  breadcrumbs: z.array(z.object({ at: z.number(), text: z.string().max(200) })).max(15),
});
