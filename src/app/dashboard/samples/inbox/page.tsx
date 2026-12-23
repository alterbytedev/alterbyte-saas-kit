import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { requirePageAccess } from "@/lib/server/auth";
import { Inbox } from "./Inbox";

export const metadata: Metadata = { title: "Inbox" };

export default async function InboxPage() {
  await requirePageAccess("/dashboard/samples/inbox");

  return (
    <div className="max-w-5xl space-y-4">
      <PageHeader title="Inbox" description="Enter sends, Shift+Enter starts a new line." />
      <Inbox />
    </div>
  );
}
