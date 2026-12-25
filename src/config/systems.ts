import "server-only";

import { env } from "./env";
import { readUrl } from "./read-url";

/** Another system that this app calls with `callSystem`. */
export interface System {
  /** People see it when it does not answer: "Automation does not answer now". */
  name: string;
  /** Without a slash at the end. */
  url: string;
  /** A system of our own: signs every request, and checks what it sends. */
  secret?: string;
  /** A system of others: its key, such as `{ Authorization: "Bearer …" }`. */
  headers?: Record<string, string>;
}

const SECRET = /^whsec_[A-Za-z0-9+/]{32,}={0,2}$/;

/** Half a set-up is an error at the start, not a button that does not work. */
export function readOwnSystem(name: string, setting: string, url: string | undefined, secret: string | undefined) {
  if (!url && !secret) return null;
  if (!url || !secret) throw new Error(`Set ${setting}_URL and ${setting}_SECRET, or none of them. See docs/guide/other-systems.md`);
  if (!secret.split(" ").every((part) => SECRET.test(part))) {
    throw new Error(`${setting}_SECRET is not a secret. Make one with: echo "whsec_$(openssl rand -base64 32)"`);
  }
  return { name, url: readUrl(`${setting}_URL`, url).href.replace(/\/$/, ""), secret } satisfies System;
}

/** The Python service in `services/automation`. Null while it is not set up. */
export const automation = readOwnSystem("Automation", "AUTOMATION", env.AUTOMATION_URL, env.AUTOMATION_SECRET);
