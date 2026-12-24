import type { Metadata } from "next";
import { Page } from "@/components/layout/Page";
import { requirePageAccess } from "@/lib/server/auth";
import { Inbox } from "./Inbox";

export const metadata: Metadata = { title: "Inbox" };

export default async function InboxPage() {
  await requirePageAccess("/dashboard/samples/inbox");

  return (
    <Page width="full" title="Inbox" description="Enter sends, Shift+Enter starts a new line.">
      <Inbox />
    </Page>
  );
}
