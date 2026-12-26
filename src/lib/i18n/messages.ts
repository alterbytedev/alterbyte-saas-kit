import type { Locale } from "./index";

/** Every text of the translated pages. A language without one of these keys does not compile. */
const en = {
  "survey.title": "Customer feedback",
  "survey.intro": "It takes about a minute. Your answers are read by the team of {company}.",
  "survey.send": "Send answers",
  "survey.thanks.title": "Thank you",
  "survey.thanks.text": "Your answers were sent. They help us improve.",
  "survey.required": "Fields marked * are required.",
  "locale.label": "Language",
} as const;

export type MessageKey = keyof typeof en;

const id: Record<MessageKey, string> = {
  "survey.title": "Masukan pelanggan",
  "survey.intro": "Butuh sekitar satu menit. Jawaban Anda dibaca oleh tim {company}.",
  "survey.send": "Kirim jawaban",
  "survey.thanks.title": "Terima kasih",
  "survey.thanks.text": "Jawaban Anda sudah terkirim. Ini membantu kami berkembang.",
  "survey.required": "Kolom bertanda * wajib diisi.",
  "locale.label": "Bahasa",
};

const dictionaries: Record<Locale, Record<MessageKey, string>> = { en, id };

/** The text in a language, with `{name}` parts filled in from `values`. */
export function translate(locale: Locale, key: MessageKey, values: Record<string, string> = {}): string {
  return dictionaries[locale][key].replace(/\{(\w+)\}/g, (_, name: string) => values[name] ?? `{${name}}`);
}
