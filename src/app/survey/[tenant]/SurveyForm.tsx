"use client";

import { useContext, useState, type ReactNode } from "react";
import { Choice, Form, FormError, FormField, Input, SubmitButton, Textarea } from "@/components/ui";
import { FormContext } from "@/components/ui/form-field";
import { FAVORITES, RECOMMEND, surveySchema } from "@/app/dashboard/samples/survey/schema";
import type { Locale } from "@/lib/i18n";
import { translate } from "@/lib/i18n/messages";
import { sendSurvey } from "./actions";

/** A group of radio buttons or checkboxes with one legend and one error for the group. */
function ChoiceGroup({ name, legend, children }: { name: string; legend: string; children: ReactNode }) {
  const form = useContext(FormContext);
  const message = form?.fieldErrors[name];
  return (
    <fieldset className="space-y-2" aria-invalid={message ? true : undefined} aria-describedby={message ? `${name}-error` : undefined}>
      <legend className="mb-2 font-medium">{legend}</legend>
      {children}
      <FormError id={`${name}-error`} message={message} />
    </fieldset>
  );
}

const RATINGS = [
  { value: 5, label: "Very satisfied" },
  { value: 4, label: "Satisfied" },
  { value: 3, label: "Neutral" },
  { value: 2, label: "Unsatisfied" },
  { value: 1, label: "Very unsatisfied" },
];

/** The public survey. One question at a time is too slow for a phone; all of them fit on one screen. */
export function SurveyForm({ tenantId, locale }: { tenantId: string; locale: Locale }) {
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <section aria-live="polite" className="space-y-2 py-6 text-center">
        <h2 className="text-xl font-semibold">{translate(locale, "survey.thanks.title")}</h2>
        <p className="text-muted-foreground">{translate(locale, "survey.thanks.text")}</p>
      </section>
    );
  }

  return (
    <Form schema={surveySchema} action={(data) => sendSurvey(tenantId, data)} onSuccess={() => setSent(true)} className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField name="name" label="Your name (optional)">
          <Input autoComplete="name" />
        </FormField>
        <FormField name="email" label="Email (optional)" hint="Only if you want us to reply">
          <Input type="email" inputMode="email" autoComplete="email" />
        </FormField>
      </div>

      <ChoiceGroup name="satisfaction" legend="How satisfied are you with us? *">
        {RATINGS.map(({ value, label }) => (
          <Choice key={value} type="radio" name="satisfaction" value={String(value)} label={`${value} · ${label}`} />
        ))}
      </ChoiceGroup>

      <ChoiceGroup name="recommend" legend="Would you recommend us to a friend? *">
        <div className="grid gap-2 sm:grid-cols-3">
          {RECOMMEND.map(({ value, label }) => (
            <Choice key={value} type="radio" name="recommend" value={value} label={label} />
          ))}
        </div>
      </ChoiceGroup>

      <ChoiceGroup name="favorites" legend="What do you like most? (optional)">
        <div className="grid gap-2 sm:grid-cols-2">
          {FAVORITES.map(({ value, label }) => (
            <Choice key={value} type="checkbox" name="favorites" value={value} label={label} />
          ))}
        </div>
      </ChoiceGroup>

      <FormField name="comment" label="What should we improve? (optional)" showCount>
        <Textarea rows={4} placeholder="Tell us in your own words" />
      </FormField>

      <ChoiceGroup name="consent" legend="Permission">
        <Choice type="checkbox" name="consent" value="on" label="I agree that my answers are used to improve the service. *" />
      </ChoiceGroup>

      <SubmitButton size="lg" className="w-full sm:w-auto">
        {translate(locale, "survey.send")}
      </SubmitButton>
      <p className="text-xs text-muted-foreground">{translate(locale, "survey.required")}</p>
    </Form>
  );
}
