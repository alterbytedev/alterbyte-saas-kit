import type { Metadata } from "next";
import { Inbox } from "lucide-react";
import { ContentSection } from "@/components/layout/ContentSection";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Callout } from "@/components/ui/callout";
import { Disclosure } from "@/components/ui/disclosure";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton, TableSkeleton } from "@/components/ui/skeleton";
import { Status } from "@/components/ui/status";
import { requirePageAccess } from "@/lib/server/auth";
import { DismissibleNote, RecordComments, ToastButtons } from "./MessageDemos";

export const metadata: Metadata = { title: "Messages" };

export default async function FeedbackPage() {
  await requirePageAccess("/dashboard/samples/feedback");

  return (
    <div className="max-w-5xl space-y-8">
      <PageHeader
        title="Messages"
        description="Tell people what happened, what needs attention and what to do next."
      />
      <ContentSection
        title="After an action"
        description="A short message that goes away by itself."
      >
        <ToastButtons />
      </ContentSection>
      <ContentSection title="Notes on the page" description="For things people must know before they continue.">
        <div className="grid gap-3 md:grid-cols-2">
          <Callout variant="info"><p>Prices change on 1 January. Existing contracts keep their price.</p></Callout>
          <Callout variant="success"><p>Your domain is verified. Emails now come from your own address.</p></Callout>
          <Callout variant="warning"><p>Your card expires this month. Update it to avoid an interruption.</p></Callout>
          <Callout variant="destructive"><p>The last sync failed. Records changed since 14:00 are missing.</p></Callout>
        </div>
        <DismissibleNote />
      </ContentSection>
      <ContentSection title="Comments" description="Remarks on one record, with answers. You can change and delete your own.">
        <div className="max-w-2xl"><RecordComments /></div>
      </ContentSection>
      <div className="grid gap-8 md:grid-cols-2">
        <ContentSection title="Status and tags" description="A status changes over time. A tag describes a kind.">
          <div className="flex flex-wrap gap-4">
            <Status tone="success">Active</Status>
            <Status tone="warning">Needs review</Status>
            <Status tone="destructive">Blocked</Status>
            <Status tone="neutral">Draft</Status>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">Contract</Badge>
            <Badge variant="secondary">Internal</Badge>
            <Badge variant="success">New</Badge>
            <Badge variant="destructive">Expired</Badge>
          </div>
        </ContentSection>
        <ContentSection title="Questions and answers" description="Opens one at a time.">
          <div>
            <Disclosure title="Who can approve a request?" name="faq" defaultOpen>
              Anyone with the approver role in the same cost centre.
            </Disclosure>
            <Disclosure title="Can I change a request after sending it?" name="faq">
              Yes, until the first person has approved it.
            </Disclosure>
            <Disclosure title="How long are files kept?" name="faq">
              Seven years after the request is closed.
            </Disclosure>
          </div>
        </ContentSection>
        <ContentSection title="Nothing here yet">
          <EmptyState
            icon={Inbox}
            title="No messages"
            description="Messages from your customers show up here."
          />
        </ContentSection>
        <ContentSection title="Loading">
          <div aria-busy="true" className="space-y-3">
            <Skeleton className="h-5 w-40" />
            <TableSkeleton rows={3} columns={3} />
          </div>
        </ContentSection>
      </div>
    </div>
  );
}
