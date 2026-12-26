"use client";

import { useTransition } from "react";
import { setLocale } from "@/lib/i18n/actions";
import { LOCALE_NAMES, LOCALES, type Locale } from "@/lib/i18n";
import { NativeSelect, NativeSelectOption } from "@/components/ui";

/** Chooses the language of the site. The page is shown again in that language at once. */
export function LocaleSwitch({ current, label }: { current: Locale; label: string }) {
  const [pending, start] = useTransition();
  return (
    <NativeSelect
      aria-label={label}
      defaultValue={current}
      disabled={pending}
      onChange={(event) => {
        const { value } = event.target;
        start(() => setLocale(value));
      }}
    >
      {LOCALES.map((locale) => (
        <NativeSelectOption key={locale} value={locale}>
          {LOCALE_NAMES[locale]}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}
