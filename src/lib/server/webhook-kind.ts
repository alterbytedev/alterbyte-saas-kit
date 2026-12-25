import "server-only";

import { z } from "zod";
import type { Tx } from "./rules";
import { readSignedId } from "./signature";

/** One message of another system. */
export interface Message {
  /** The same when it is sent again. */
  id: string;
  type: string;
  data: unknown;
}

interface EventKind<Data = unknown> {
  data: z.ZodType<Data>;
  /**
   * Saves with `tx`: together with the note that this message was handled, so it happens
   * once. Keep it below a second. What it returns runs after that, such as `notify`.
   */
  handle: (data: Data, tx: Tx) => Promise<void | (() => Promise<unknown>)>;
}

/** Someone who may send us messages. List it in `src/config/webhooks.ts`. */
export interface Webhook {
  /** Proves who sent it, and finds the message in it. Null: it is not from them. */
  read: (headers: Headers, body: string) => Message | null;
  /** The messages we do something with, by type. All others are accepted and ignored. */
  events: Record<string, EventKind>;
}

/** Describes what happens with one type of message. */
export function defineEvent<Data>(kind: EventKind<Data>): EventKind {
  // The data is always read with the schema of the same kind first.
  return kind as EventKind;
}

const envelope = z.object({ type: z.string(), data: z.unknown() });

/** `read` for a system of our own: signed with the shared secret, with `type` and `data` in the body. */
export const readOwnMessage = (secret: string): Webhook["read"] => (headers, body) => {
  const id = readSignedId(secret, headers, body);
  return id === null ? null : { id, ...envelope.parse(JSON.parse(body)) };
};
