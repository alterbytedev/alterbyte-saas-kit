"use client";

import { useContext, useState, type ReactNode } from "react";
import { Choice, Form, FormError, FormField, Input, SubmitButton, Textarea } from "@/components/ui";
import { FormContext } from "@/components/ui/form-field";
import { FAVORITES, RECOMMEND, surveySchemas } from "@/app/dashboard/samples/survey/schema";
import type { Locale } from "@/lib/i18n";
import { translate, type MessageKey } from "@/lib/i18n/messages";
import { sendSurvey } from "./actions";

/** A group of radio buttons or checkboxes with one legend and one error for the group. */
function ChoiceGroup({ name, legend, children }: { name: string; legend: string; children: ReactNode }) {
  const form = useContext(FormContext);
  const message = form?.fieldErrors[name];
  return (
    <fieldset data-field={name} className="space-y-2" aria-invalid={message ? true : undefined} aria-describedby={message ? `${name}-error` : undefined}>
      <legend className="mb-2 font-medium">{legend}</legend>
      {children}
      <FormError id={`${name}-error`} message={message} />
    </fieldset>
  );
}

const RATINGS = [5, 4, 3, 2, 1] as const;

/** The public survey. One question at a time is too slow for a phone; all of them fit on one screen. */
export function SurveyForm({ tenantId, locale }: { tenantId: string; locale: Locale }) {
  const [sent, setSent] = useState(false);
  const text = (key: MessageKey) => translate(locale, key);

  if (sent) {
    return (
      <section aria-live="polite" className="space-y-2 py-6 text-center">
        <h2 className="text-xl font-semibold">{text("survey.thanks.title")}</h2>
        <p className="text-muted-foreground">{text("survey.thanks.text")}</p>
      </section>
    );
  }

  return (
    <Form schema={surveySchemas[locale]} action={(data) => sendSurvey(tenantId, data)} onSuccess={() => setSent(true)} className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField name="name" label={text("survey.name")}>
          <Input autoComplete="name" />
        </FormField>
        <FormField name="email" label={text("survey.email")} hint={text("survey.email.hint")}>
          <Input type="email" inputMode="email" autoComplete="email" />
        </FormField>
      </div>

      <ChoiceGroup name="satisfaction" legend={text("survey.satisfaction")}>
        {RATINGS.map((value) => (
          <Choice key={value} type="radio" name="satisfaction" value={String(value)} label={`${value} · ${text(`survey.satisfaction.${value}`)}`} />
        ))}
      </ChoiceGroup>

      <ChoiceGroup name="recommend" legend={text("survey.recommend")}>
        <div className="grid gap-2 sm:grid-cols-3">
          {RECOMMEND.map(({ value }) => (
            <Choice key={value} type="radio" name="recommend" value={value} label={text(`survey.recommend.${value}`)} />
          ))}
        </div>
      </ChoiceGroup>

      <ChoiceGroup name="favorites" legend={text("survey.favorites")}>
        <div className="grid gap-2 sm:grid-cols-2">
          {FAVORITES.map(({ value }) => (
            <Choice key={value} type="checkbox" name="favorites" value={value} label={text(`survey.favorites.${value}`)} />
          ))}
        </div>
      </ChoiceGroup>

      <FormField name="comment" label={text("survey.comment")} showCount>
        <Textarea rows={4} placeholder={text("survey.comment.placeholder")} />
      </FormField>

      <ChoiceGroup name="consent" legend={text("survey.consent")}>
        <Choice type="checkbox" name="consent" value="on" label={text("survey.consent.label")} />
      </ChoiceGroup>

      <SubmitButton size="lg" className="w-full sm:w-auto">
        {text("survey.send")}
      </SubmitButton>
      <p className="text-xs text-muted-foreground">{text("survey.required")}</p>
    </Form>
  );
}
