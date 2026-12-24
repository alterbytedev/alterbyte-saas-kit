import "server-only";

import type { z } from "zod";
import type { Permission } from "@/lib/rbac";

export interface TaskContext<Input = unknown> {
  id: string;
  tenantId: string;
  userId: string;
  /** What was given at the start, checked again with the schema. */
  input: Input;
  /** 1 at first, one more after each "Try again". */
  attempt: number;
}

interface Shared<Input> {
  /** For the list and the notifications: "Monthly report". */
  title: string;
  /** Who may start it. */
  permission: Permission;
  /** The page that shows it. The notification goes there. */
  href: string;
  input: z.ZodType<Input>;
  /** How much there is to do. For work of another system, 100 makes it a percentage. */
  steps: number | ((input: Input) => number);
  /** Minutes without news before it counts as failed. 2 for own steps, 60 for another system. */
  patience?: number;
}

/** Work that this app does itself. */
interface OwnWork<Input> extends Shared<Input> {
  /**
   * One step, 0 at first. Keep it far below a minute, and save its result. It can
   * run twice when the server stops halfway, so doing it again must do no harm.
   * Throw a `RuleError` with a message for the person, or any other error.
   */
  run: (step: number, context: TaskContext<Input>) => Promise<void>;
}

/** Work that another system does. It tells us how far it is, at `callback`. */
interface OutsideWork<Input> extends Shared<Input> {
  start: (context: TaskContext<Input> & { callback: { url: string; token: string } }) => Promise<void>;
}

export type TaskKind<Input = unknown> = OwnWork<Input> | OutsideWork<Input>;

/** Describes work that goes on in the background. List it in `src/config/background-tasks.ts`. */
export function defineTask<Input>(kind: TaskKind<Input>): TaskKind {
  // The input is always read with the schema of the same kind first.
  return kind as TaskKind;
}
