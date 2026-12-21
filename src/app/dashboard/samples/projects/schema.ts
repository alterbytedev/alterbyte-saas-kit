import { z } from "zod";

export const PROJECT_STATUSES = ["planned", "active", "done"] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  planned: "Planned",
  active: "Active",
  done: "Done",
};

/** One schema for the forms and for the API. `coerce` lets JSON send the date as text. */
export const projectSchema = z.object({
  name: z.string().trim().min(2, "Use at least 2 characters").max(80, "Use at most 80 characters"),
  status: z.enum(PROJECT_STATUSES, "Choose a status"),
  dueDate: z.coerce.date("Enter a valid date").optional(),
  ownerId: z.string().optional(),
});

export type ProjectInput = z.infer<typeof projectSchema>;

/** A project as the browser gets it from the API: dates are text. */
export interface ProjectListItem {
  id: string;
  name: string;
  status: ProjectStatus;
  dueDate: string | null;
  createdAt: string;
  owner: { id: string; name: string } | null;
}
