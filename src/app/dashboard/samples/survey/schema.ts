import { z } from "zod";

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

/** The answers of the public survey. The browser and the server check them with this one schema. */
export const surveySchema = z.object({
  name: z.string().trim().max(60, "Use at most 60 characters").optional(),
  email: z.string().trim().email("Enter an email like name@example.com").optional(),
  satisfaction: z.coerce
    .number("Choose a rating from 1 to 5")
    .int("Choose a rating from 1 to 5")
    .min(1, "Choose a rating from 1 to 5")
    .max(5, "Choose a rating from 1 to 5"),
  favorites: z.array(z.enum(FAVORITES.map(({ value }) => value), "Choose one of the options")).optional(),
  recommend: z.enum(RECOMMEND.map(({ value }) => value), "Choose one answer"),
  comment: z.string().trim().max(MAX_COMMENT, `Use at most ${MAX_COMMENT} characters`).optional(),
  consent: z.preprocess((value) => value === "on", z.literal(true, "Tick the box to send your answers")),
});

export type SurveyForm = z.infer<typeof surveySchema>;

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
