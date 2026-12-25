import "server-only";

import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

/**
 * Proves who sent a message and that nobody changed it, the way of
 * https://www.standardwebhooks.com. `services/automation/signing.py` does the same.
 */
const PREFIX = "whsec_";
/** Older messages are refused, so a stolen one is soon useless. */
const MAX_AGE_SECONDS = 5 * 60;

/** Takes the same time for every wrong value, so nobody can guess it letter by letter. */
export function isSameSecret(given: string, expected: string): boolean {
  const [a, b] = [Buffer.from(given), Buffer.from(expected)];
  return a.length === b.length && timingSafeEqual(a, b);
}

const sign = (secret: string, id: string, time: string, body: string) =>
  `v1,${createHmac("sha256", Buffer.from(secret.slice(PREFIX.length), "base64")).update(`${id}.${time}.${body}`).digest("base64")}`;

/** The same `id` again means: the same message again. While a secret is replaced, a setting holds two: the first one signs. */
export function signBody(secret: string, body: string, id: string = randomUUID()): Record<string, string> {
  const time = String(Math.floor(Date.now() / 1000));
  return { "webhook-id": id, "webhook-timestamp": time, "webhook-signature": sign(secret.split(" ")[0], id, time, body) };
}

/** The id of the message, or null when it is not from someone with the secret. `body` is the text as it came in. */
export function readSignedId(secret: string, headers: Headers, body: string): string | null {
  const [id, time, signatures] = ["webhook-id", "webhook-timestamp", "webhook-signature"].map((name) => headers.get(name) ?? "");
  if (!id || id.length > 200 || !(Math.abs(Date.now() / 1000 - Number(time || NaN)) <= MAX_AGE_SECONDS)) return null;
  const expected = secret.split(" ").map((part) => sign(part, id, time, body));
  return signatures.split(" ").slice(0, 5).some((given) => expected.some((right) => isSameSecret(given, right))) ? id : null;
}
