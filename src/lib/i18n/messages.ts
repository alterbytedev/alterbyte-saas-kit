import type { Locale } from "./index";

/** Every text of the translated pages. A language without one of these keys does not compile. */
const en = {
  // samples:start
  "survey.title": "Customer feedback",
  "survey.intro": "It takes about a minute. Your answers are read by the team of {company}.",
  "survey.send": "Send answers",
  "survey.thanks.title": "Thank you",
  "survey.thanks.text": "Your answers were sent. They help us improve.",
  "survey.required": "Fields marked * are required.",
  "survey.name": "Your name (optional)",
  "survey.email": "Email (optional)",
  "survey.email.hint": "Only if you want us to reply",
  "survey.satisfaction": "How satisfied are you with us? *",
  "survey.satisfaction.5": "Very satisfied",
  "survey.satisfaction.4": "Satisfied",
  "survey.satisfaction.3": "Neutral",
  "survey.satisfaction.2": "Unsatisfied",
  "survey.satisfaction.1": "Very unsatisfied",
  "survey.recommend": "Would you recommend us to a friend? *",
  "survey.recommend.yes": "Yes",
  "survey.recommend.maybe": "Maybe",
  "survey.recommend.no": "No",
  "survey.favorites": "What do you like most? (optional)",
  "survey.favorites.price": "Price",
  "survey.favorites.quality": "Quality",
  "survey.favorites.service": "Service",
  "survey.favorites.delivery": "Delivery",
  "survey.comment": "What should we improve? (optional)",
  "survey.comment.placeholder": "Tell us in your own words",
  "survey.consent": "Permission",
  "survey.consent.label": "I agree that my answers are used to improve the service. *",
  "survey.error.max": "Use at most {max} characters",
  "survey.error.email": "Enter an email like name@example.com",
  "survey.error.satisfaction": "Choose a rating from 1 to 5",
  "survey.error.option": "Choose one of the options",
  "survey.error.recommend": "Choose one answer",
  "survey.error.consent": "Tick the box to send your answers",
  "survey.error.unknown": "This survey does not exist",
  "survey.error.tooMany": "Too many answers from this address. Try again in a few minutes.",
  // samples:end
  "locale.label": "Language",
} as const;

export type MessageKey = keyof typeof en;

const id: Record<MessageKey, string> = {
  // samples:start
  "survey.title": "Masukan pelanggan",
  "survey.intro": "Butuh sekitar satu menit. Jawaban Anda dibaca oleh tim {company}.",
  "survey.send": "Kirim jawaban",
  "survey.thanks.title": "Terima kasih",
  "survey.thanks.text": "Jawaban Anda sudah terkirim. Ini membantu kami berkembang.",
  "survey.required": "Kolom bertanda * wajib diisi.",
  "survey.name": "Nama Anda (opsional)",
  "survey.email": "Email (opsional)",
  "survey.email.hint": "Hanya jika Anda ingin dibalas",
  "survey.satisfaction": "Seberapa puas Anda dengan kami? *",
  "survey.satisfaction.5": "Sangat puas",
  "survey.satisfaction.4": "Puas",
  "survey.satisfaction.3": "Biasa saja",
  "survey.satisfaction.2": "Tidak puas",
  "survey.satisfaction.1": "Sangat tidak puas",
  "survey.recommend": "Apakah Anda akan merekomendasikan kami ke teman? *",
  "survey.recommend.yes": "Ya",
  "survey.recommend.maybe": "Mungkin",
  "survey.recommend.no": "Tidak",
  "survey.favorites": "Apa yang paling Anda sukai? (opsional)",
  "survey.favorites.price": "Harga",
  "survey.favorites.quality": "Kualitas",
  "survey.favorites.service": "Pelayanan",
  "survey.favorites.delivery": "Pengiriman",
  "survey.comment": "Apa yang perlu kami perbaiki? (opsional)",
  "survey.comment.placeholder": "Ceritakan dengan kata-kata Anda sendiri",
  "survey.consent": "Persetujuan",
  "survey.consent.label": "Saya setuju jawaban saya dipakai untuk memperbaiki layanan. *",
  "survey.error.max": "Paling banyak {max} karakter",
  "survey.error.email": "Isi email seperti nama@contoh.com",
  "survey.error.satisfaction": "Pilih nilai dari 1 sampai 5",
  "survey.error.option": "Pilih salah satu pilihan",
  "survey.error.recommend": "Pilih satu jawaban",
  "survey.error.consent": "Centang kotak ini untuk mengirim jawaban",
  "survey.error.unknown": "Kuesioner ini tidak ada",
  "survey.error.tooMany": "Terlalu banyak jawaban dari alamat ini. Coba lagi beberapa menit lagi.",
  // samples:end
  "locale.label": "Bahasa",
};

const dictionaries: Record<Locale, Record<MessageKey, string>> = { en, id };

/** The text in a language, with `{name}` parts filled in from `values`. */
export function translate(locale: Locale, key: MessageKey, values: Record<string, string> = {}): string {
  return dictionaries[locale][key].replace(/\{(\w+)\}/g, (_, name: string) => values[name] ?? `{${name}}`);
}
