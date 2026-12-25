import "server-only";

import type { z } from "zod";
import type { System } from "@/config/systems";
import { reportError } from "./report-error";
import { RuleError } from "./rules";
import { signBody } from "./signature";

const ATTEMPTS = 3;
const FIRST_WAIT_MS = 300;
/** Too busy, or restarting. A moment later it can work. */
const TEMPORARY = [429, 502, 503, 504];

interface Call<Answer> {
  /** What has to be in the answer. The rest is left out. */
  answer: z.ZodType<Answer>;
  /** Sent as JSON. */
  body?: unknown;
  /** `POST` when there is a body, else `GET`. */
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /**
   * Names this piece of work, such as `invoice-42`. The other system does the same key only
   * once, so the call may be repeated. Without it, only a `GET` is.
   */
  key?: string;
  /** For each attempt. Work that takes longer is a background task. */
  timeoutMs?: number;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The answer as text, or why there is none. A cut-off answer counts as none. */
async function send(url: string, init: RequestInit, timeoutMs: number): Promise<{ status: number; text: string } | { cause: unknown }> {
  try {
    // A redirect would take the key along to another address.
    const response = await fetch(url, { ...init, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(timeoutMs) });
    return { status: response.status, text: await response.text() };
  } catch (cause) {
    return { cause };
  }
}

/**
 * Asks another system something. When it does not answer, it is logged and the person gets a
 * `RuleError` to read. An answer that is wrong is a mistake to fix, so that is an ordinary error.
 */
export async function callSystem<Answer>(system: System, path: string, { answer, body, method, key, timeoutMs = 10_000 }: Call<Answer>): Promise<Answer> {
  const text = body === undefined ? "" : JSON.stringify(body);
  const way = method ?? (text ? "POST" : "GET");
  const attempts = way === "GET" || key ? ATTEMPTS : 1;
  // Without the part after the question mark: it can hold personal data.
  const what = `${way} ${path.split("?")[0]} of ${system.name}`;

  for (let attempt = 1; ; attempt++) {
    const headers = {
      ...(text && { "Content-Type": "application/json" }),
      ...(key && { "Idempotency-Key": key }),
      ...system.headers,
      ...(system.secret && signBody(system.secret, text, key)),
    };
    const result = await send(`${system.url}${path}`, { method: way, headers, body: text || undefined }, timeoutMs);
    const isTemporary = "cause" in result || TEMPORARY.includes(result.status);
    if (isTemporary && attempt < attempts) {
      // Not all at the same moment again, when many are waiting.
      await wait(FIRST_WAIT_MS * 3 ** (attempt - 1) * (0.5 + Math.random()));
      continue;
    }
    if ("cause" in result || result.status >= 500 || isTemporary) {
      await reportError(new Error(`${what} failed${"cause" in result ? "" : ` with ${result.status}`}`, { cause: "cause" in result ? result.cause : undefined }), "system");
      throw new RuleError(`${system.name} does not answer now. Try again later.`);
    }
    if (result.status >= 400) throw new Error(`${what} was refused with ${result.status}`);
    return readAnswer(answer, result.text, what);
  }
}

function readAnswer<Answer>(schema: z.ZodType<Answer>, text: string, what: string): Answer {
  let json: unknown;
  try {
    json = text ? JSON.parse(text) : undefined;
  } catch {
    throw new Error(`${what} did not answer with JSON`);
  }
  const parsed = schema.safeParse(json);
  // Names the fields, not what was in them.
  if (!parsed.success) throw new Error(`${what} gave another answer than expected: ${parsed.error.issues.map(({ path, message }) => `${path.join(".")} ${message}`).join(", ")}`);
  return parsed.data;
}
