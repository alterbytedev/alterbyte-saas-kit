import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicTenant } from "@/app/dashboard/samples/survey/survey.service";
import { currentLocale } from "@/lib/server/locale";
import { translate } from "@/lib/i18n/messages";
import { LocaleSwitch } from "@/components/providers/locale-switch";
import { SurveyForm } from "./SurveyForm";

// Answers of one company: not for search engines.
export async function generateMetadata(): Promise<Metadata> {
  return { title: translate(await currentLocale(), "survey.title"), robots: { index: false, follow: false } };
}

/** Public: no sign-in, no sidebar. A top bar with the name of the company and a language choice, and one centred form. */
export default async function PublicSurveyPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant: tenantId } = await params;
  const tenant = await getPublicTenant(tenantId);
  if (!tenant) notFound();
  const locale = await currentLocale();

  return (
    <div lang={locale} className="min-h-dvh bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-4 px-4 py-3">
          <span className="font-semibold">{tenant.name}</span>
          <LocaleSwitch current={locale} label={translate(locale, "locale.label")} />
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
        <article className="rounded-xl border bg-background p-5 sm:p-8">
          <h1 className="text-2xl font-semibold">{translate(locale, "survey.title")}</h1>
          <p className="mt-2 mb-8 text-muted-foreground">{translate(locale, "survey.intro", { company: tenant.name })}</p>
          <SurveyForm tenantId={tenant.id} locale={locale} />
        </article>
      </main>
    </div>
  );
}
