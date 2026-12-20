import "server-only";

const RULES: [RegExp, string][] = [
  // postgres://user:pass@host
  [/\b([a-z][a-z+]*:\/\/)[^\s/@:]+:[^\s/@]+@/gi, "$1[removed]@"],
  [/\beyJ[\w-]+\.[\w-]+\.[\w-]*/g, "[token]"],
  [/\b(bearer|basic)\s+[\w.~+/=-]{8,}/gi, "$1 [removed]"],
  [/([?&][\w.[\]-]+=)[^&\s"')]+/g, "$1[removed]"],
  [/\b((?:password|passwd|secret|token|api[_-]?key|authorization|cookie)["']?\s*[:=]\s*)("[^"]*"|'[^']*'|[^\s,;}]+)/gi, "$1[removed]"],
  [/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email]"],
];

/** Takes personal data and secrets out of text that is stored, and may be pasted into an AI. */
export function redact(text: string): string {
  return RULES.reduce((result, [pattern, replacement]) => result.replace(pattern, replacement), text);
}
