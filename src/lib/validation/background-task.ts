import { z } from "zod";

export const startTaskSchema = z.object({
  kind: z.string("Say which task to start").max(60),
  input: z.unknown().optional(),
});

export const taskActionSchema = z.object({
  action: z.enum(["pause", "resume", "cancel"], "Use pause, resume or cancel"),
});

/** What another system tells about its work. `done` is how much is finished, not how much was added. */
export const taskCallbackSchema = z.object({
  status: z.enum(["running", "succeeded", "failed"], "Use running, succeeded or failed"),
  done: z.number().int().min(0).optional(),
  /** Shown to the person, so without technical details. */
  error: z.string().max(300).optional(),
});
export type TaskCallback = z.infer<typeof taskCallbackSchema>;
