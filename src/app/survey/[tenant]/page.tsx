import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicTenant } from "@/app/dashboard/samples/survey/survey.service";
import { SurveyForm } from "./SurveyForm";

// Answers of one company: not for search engines.
export const metadata: Metadata = { title: "Customer feedback", robots: { index: false, follow: false } };

/** Public: no sign-in, no sidebar. A top bar with the name of the company and one centred form. */
export default async function PublicSurveyPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant: tenantId } = await params;
  const tenant = await getPublicTenant(tenantId);
  if (!tenant) notFound();

  return (
    <div className="min-h-dvh bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-2xl items-center px-4 py-3">
          <span className="font-semibold">{tenant.name}</span>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
        <article className="rounded-xl border bg-background p-5 sm:p-8">
          <h1 className="text-2xl font-semibold">Customer feedback</h1>
          <p className="mt-2 mb-8 text-muted-foreground">It takes about a minute. Your answers are read by the team of {tenant.name}.</p>
          <SurveyForm tenantId={tenant.id} />
        </article>
      </main>
    </div>
  );
}
