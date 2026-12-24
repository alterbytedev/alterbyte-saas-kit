import "server-only";

/**
 * Each rule starts at the beginning of a word, with `(?<!…)`. Without it, a long
 * text without a match is read again from every letter, and the server is stuck.
 */
const RULES: [RegExp, string][] = [
  // postgres://user:pass@host
  [/(?<![a-z+])([a-z+]+:\/\/)[^\s/@:]+:[^\s/@]+@/gi, "$1[removed]@"],
  [/(?<![\w-])(?=[\w-]+\.[\w-]+\.)([\w-]*?)\beyJ[\w-]+\.[\w-]+\.[\w-]*/g, "$1[token]"],
  [/\b(bearer|basic)\s+[\w.~+/=-]{8,}/gi, "$1 [removed]"],
  [/([?&][\w.[\]-]+=)[^&\s"')]+/g, "$1[removed]"],
  [/\b((?:password|passwd|secret|token|api[_-]?key|authorization|cookie)["']?\s*[:=]\s*)("[^"]*"|'[^']*'|[^\s,;}]+)/gi, "$1[removed]"],
  [/(?<![\w.+-])[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email]"],
];

/** Takes personal data and secrets out of text that is stored, and may be pasted into an AI. */
export function redact(text: string): string {
  return RULES.reduce((result, [pattern, replacement]) => result.replace(pattern, replacement), text);
}
