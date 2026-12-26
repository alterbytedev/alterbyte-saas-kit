import { z } from "zod";
import type { Locale } from "@/lib/i18n";
import { translate } from "@/lib/i18n/messages";

export const MAX_COMMENT = 1000;

export const FAVORITES = [
  { value: "price", label: "Price" },
  { value: "quality", label: "Quality" },
  { value: "service", label: "Service" },
  { value: "delivery", label: "Delivery" },
] as const;

export const RECOMMEND = [
  { value: "yes", label: "Yes" },
  { value: "maybe", label: "Maybe" },
  { value: "no", label: "No" },
] as const;

const makeSchema = (locale: Locale) => {
  const max = (count: number) => translate(locale, "survey.error.max", { max: String(count) });
  const rating = translate(locale, "survey.error.satisfaction");
  return z.object({
    name: z.string().trim().max(60, max(60)).optional(),
    email: z.string().trim().email(translate(locale, "survey.error.email")).optional(),
    satisfaction: z.coerce.number(rating).int(rating).min(1, rating).max(5, rating),
    favorites: z.array(z.enum(FAVORITES.map(({ value }) => value), translate(locale, "survey.error.option"))).optional(),
    recommend: z.enum(RECOMMEND.map(({ value }) => value), translate(locale, "survey.error.recommend")),
    comment: z.string().trim().max(MAX_COMMENT, max(MAX_COMMENT)).optional(),
    consent: z.preprocess((value) => value === "on", z.literal(true, translate(locale, "survey.error.consent"))),
  });
};

/** The answers of the public survey, with the errors in each language. The browser and the server check them with this one schema. */
export const surveySchemas: Record<Locale, ReturnType<typeof makeSchema>> = { en: makeSchema("en"), id: makeSchema("id") };

export type SurveyForm = z.infer<ReturnType<typeof makeSchema>>;

/** What is saved. Empty text is saved as "", never as null. */
export interface SurveyInput {
  name: string;
  email: string;
  satisfaction: number;
  favorites: string[];
  recommend: string;
  comment: string;
}

export function toSurveyInput(form: SurveyForm): SurveyInput {
  return {
    name: form.name ?? "",
    email: form.email ?? "",
    satisfaction: form.satisfaction,
    favorites: form.favorites ?? [],
    recommend: form.recommend,
    comment: form.comment ?? "",
  };
}
