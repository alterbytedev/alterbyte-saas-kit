/**
 * Languages of the site. The choice is kept in a cookie, so the server renders the right language at once.
 * Add a language: a new entry in LOCALES and a dictionary in `messages.ts` with every key.
 */
export const LOCALES = ["en", "id"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "locale";

export const LOCALE_NAMES: Record<Locale, string> = { en: "English", id: "Bahasa Indonesia" };

/** Any text that is not a known language becomes the default one. */
export function parseLocale(value: string | null | undefined): Locale {
  return LOCALES.find((locale) => locale === value) ?? DEFAULT_LOCALE;
}
