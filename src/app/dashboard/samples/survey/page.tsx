import type { Metadata } from "next";
import { Download, ExternalLink } from "lucide-react";
import { ButtonLink, StatGroup, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui";
import { Page } from "@/components/layout/Page";
import { ContentSection } from "@/components/layout/ContentSection";
import { requirePageAccess } from "@/lib/server/auth";
import { getActiveTenant } from "@/lib/server/tenant";
import { FAVORITES, RECOMMEND } from "./schema";
import { LiveRefresh } from "./LiveRefresh";
import { getSurveySummary, listSurveyResponses } from "./survey.service";

export const metadata: Metadata = { title: "Customer feedback" };

const label = (options: readonly { value: string; label: string }[], value: string) =>
  options.find((option) => option.value === value)?.label ?? value;

/** Answers of the public survey, newest first. The form itself is public: see the button at the top. */
export default async function SurveyPage() {
  const user = await requirePageAccess("/dashboard/samples/survey");
  const tenant = await getActiveTenant(user);
  const [summary, responses] = await Promise.all([getSurveySummary(tenant.id), listSurveyResponses(tenant.id)]);

  return (
    <Page
      width="narrow"
      title="Customer feedback"
      description="Answers from the public survey. New ones appear here as they arrive."
      actions={
        <>
          <ButtonLink href="/api/samples/survey/export" variant="outline" download>
            Download CSV <Download />
          </ButtonLink>
          <ButtonLink href={`/survey/${tenant.id}`} variant="outline" target="_blank" rel="noopener">
            Open the form <ExternalLink />
          </ButtonLink>
        </>
      }
    >
      <StatGroup
        items={[
          { label: "Answers", value: String(summary.count) },
          { label: "Average rating", value: summary.average === null ? "–" : `${summary.average.toFixed(1)} of 5` },
          { label: "Would recommend", value: summary.count === 0 ? "–" : `${Math.round((summary.recommend / summary.count) * 100)}%` },
          { label: "Last 7 days", value: String(summary.thisWeek) },
        ]}
      />
      <LiveRefresh url="/api/samples/survey/live" />
      <ContentSection title="Latest answers" description="The newest 50.">
        {responses.length === 0 ? (
          <p className="rounded-lg border p-6 text-center text-muted-foreground">No answers yet. Open the form and send one to see it here.</p>
        ) : (
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Rating</TableHead>
                  <TableHead>Recommend</TableHead>
                  <TableHead>Likes</TableHead>
                  <TableHead>Comment</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {responses.map((response) => (
                  <TableRow key={response.id}>
                    <TableCell>{response.name || "–"}</TableCell>
                    <TableCell>{response.satisfaction} / 5</TableCell>
                    <TableCell>{label(RECOMMEND, response.recommend)}</TableCell>
                    <TableCell>{response.favorites.map((value) => label(FAVORITES, value)).join(", ") || "–"}</TableCell>
                    <TableCell className="whitespace-normal">{response.comment || "–"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </ContentSection>
    </Page>
  );
}
