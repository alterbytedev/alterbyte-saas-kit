import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ErrorStatus } from "@/components/dashboard/platform/ErrorTable";
import { ResolveErrorButton } from "@/components/dashboard/platform/ResolveErrorButton";
import { ContentSection } from "@/components/layout/ContentSection";
import { PageHeader } from "@/components/layout/PageHeader";
import { CodeBlock, CopyButton, DescriptionList, Disclosure, Link } from "@/components/ui";
import { buildErrorReport } from "@/lib/error-report";
import { requirePageAccess } from "@/lib/server/auth";
import { getErrorIssue } from "@/lib/server/services/error.service";
import { cn, formatDateTime } from "@/lib/utils";
import packageJson from "../../../../../../package.json";

export const metadata: Metadata = { title: "Error" };

const { next, react, "better-auth": betterAuth, "@prisma/client": prisma } = packageJson.dependencies;
const builtWith =
  `Next.js ${next} (App Router), React ${react}, Prisma ${prisma}, Better Auth ${betterAuth}`.replaceAll("^", "");

export default async function ErrorPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ event?: string }>;
}) {
  await requirePageAccess("/dashboard/platform/errors");
  const { id } = await params;
  const issue = await getErrorIssue(id);
  if (!issue) notFound();

  const { event: eventId } = await searchParams;
  const event = issue.events.find((item) => item.id === eventId) ?? issue.events[0];
  if (!event) notFound();

  const report = buildErrorReport({ issue, event, route: issue.route, source: issue.source, stack: builtWith });

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader
        title={issue.message.slice(0, 160) || issue.name}
        description={[issue.name, issue.location ?? issue.route].filter(Boolean).join(" in ")}
        backHref="/dashboard/platform/errors"
        actions={
          <>
            <ResolveErrorButton id={issue.id} resolved={issue.resolvedAt !== null} />
            <CopyButton text={report}>Copy Error Context</CopyButton>
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-6">
          {event.snippet && <CodeBlock title="Our code">{event.snippet}</CodeBlock>}
          <CodeBlock title="Stack trace">{event.stack || "None recorded."}</CodeBlock>
          {event.breadcrumbs.length > 0 && (
            <ContentSection title="Before it happened">
              <ol className="space-y-1">
                {event.breadcrumbs.map(({ at, text }, index) => (
                  <li key={index} className="flex gap-3">
                    <span className="w-16 shrink-0 text-right text-muted-foreground tabular-nums">
                      {Math.round((event.createdAt.getTime() - at) / 1000)}s before
                    </span>
                    <span className="min-w-0 wrap-anywhere">{text}</span>
                  </li>
                ))}
              </ol>
            </ContentSection>
          )}
          <Disclosure title="Text that Copy Error Context copies">
            <CodeBlock>{report}</CodeBlock>
          </Disclosure>
        </div>
        <div className="min-w-0 space-y-6">
          <DescriptionList
            items={[
              { label: "Status", value: <ErrorStatus resolved={issue.resolvedAt !== null} /> },
              { label: "Times", value: issue.count },
              { label: "First seen", value: formatDateTime(issue.firstSeenAt) },
              { label: "User", value: event.userEmail ?? (event.userId ? "Removed user" : "Not signed in") },
              { label: "Address", value: event.path ?? "Unknown" },
              { label: "Where", value: [...new Set([issue.source, event.kind])].join(", ") },
              { label: "Error ID", value: event.code ?? "None" },
              { label: "Version", value: event.release?.slice(0, 7) ?? "Unknown" },
              { label: "Environment", value: event.environment ?? "Unknown" },
            ]}
          />
          <ContentSection title={`Last ${issue.events.length === 1 ? "time" : `${issue.events.length} times`}`}>
            <ul className="divide-y divide-border rounded-lg border border-border">
              {issue.events.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/dashboard/platform/errors/${issue.id}?event=${item.id}`}
                    aria-current={item.id === event.id ? "true" : undefined}
                    className={cn(
                      "block px-3 py-2 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
                      item.id === event.id && "bg-primary-soft"
                    )}
                  >
                    <span className="block">{formatDateTime(item.createdAt)}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {item.userEmail ?? "Not signed in"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </ContentSection>
        </div>
      </div>
    </div>
  );
}
