/**
 * pg / pg-connection-string treat prefer, require, and verify-ca as verify-full and emit a
 * process warning; set verify-full explicitly so behavior matches config without noise.
 */
const SSL_MODES_ALIASED_TO_VERIFY_FULL = new Set([
  "prefer",
  "require",
  "verify-ca",
]);

export function normalizePgConnectionStringForPool(urlString: string): string {
  try {
    const url = new URL(urlString);
    const mode = url.searchParams.get("sslmode");
    if (!mode) return urlString;
    const lower = mode.toLowerCase();
    if (SSL_MODES_ALIASED_TO_VERIFY_FULL.has(lower)) {
      url.searchParams.set("sslmode", "verify-full");
      return url.toString();
    }
  } catch {
    // non-URL strings (unlikely for Prisma) — use as-is
  }
  return urlString;
}

/**
 * Neon's pooled address ("-pooler" in the host) shares connections between
 * clients, so the lock that migrations take can stay behind and block the next
 * deploy. Migrations use the direct address of the same database instead.
 */
export function toDirectConnection(urlString: string): string {
  return urlString.replace(/-pooler(\.[^@/?]*\.neon\.tech)(?=[:/?]|$)/, "$1");
}
