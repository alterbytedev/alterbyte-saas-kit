import type { Breadcrumb } from "./error-report";

const MAX_BREADCRUMBS = 15;
const MAX_REPORTS = 10;

const breadcrumbs: Breadcrumb[] = [];
const reported = new Map<unknown, string>();

/** Reports an error that a click or form ran into, and gives the text to show. */
export function explainError(error: unknown): string {
  if (error instanceof Error && isOffline(error.message)) {
    return "No connection. Check your internet and try again.";
  }
  const code = reportBrowserError(error);
  return `Something went wrong. Reload the page and try again.${code ? ` Error code: ${code}` : ""}`;
}

/** Remembers a step, so a report shows what led to the error. Never pass what people type. */
export function addBreadcrumb(text: string): void {
  breadcrumbs.push({ at: Date.now(), text: text.slice(0, 200) });
  if (breadcrumbs.length > MAX_BREADCRUMBS) breadcrumbs.shift();
}

function createCode(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(4)), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");
}

/** Problems we cannot fix: browser extensions, and scripts the browser says nothing about. */
function isForeign(stack: string, message: string): boolean {
  return /(?:chrome|moz|safari-web)-extension:\/\//.test(stack) || /^(Script error|ResizeObserver loop)/.test(message);
}

/** No connection, or the page was left while loading. Each browser has its own words for it. */
function isOffline(message: string): boolean {
  return /^(Failed to fetch|Load failed|NetworkError|network error)/i.test(message);
}

/**
 * Sends an error from the browser to the error log and returns the code to show.
 * An error that came from the server is there already, under its own code.
 */
export function reportBrowserError(error: unknown): string | undefined {
  const { name, message, stack, digest } = (error ?? {}) as Partial<Error> & { digest?: string };
  // Next.js uses digests that start with NEXT_ for redirects and not-found pages.
  if (digest) return digest.startsWith("NEXT_") ? undefined : digest;
  const known = reported.get(error);
  if (known) return known;

  const text = message || String(error);
  if (reported.size >= MAX_REPORTS || isOffline(text) || isForeign(stack ?? "", text)) return undefined;
  const code = createCode();
  reported.set(error, code);

  const body = JSON.stringify({
    code,
    name: (name || "Error").slice(0, 100),
    message: text.slice(0, 2000),
    stack: (stack ?? "").slice(0, 8000),
    path: window.location.pathname.slice(0, 500),
    breadcrumbs,
  });
  // keepalive: also arrives when the person leaves the page.
  fetch("/api/errors", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {});
  return code;
}
