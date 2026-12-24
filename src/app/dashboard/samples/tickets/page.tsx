import type { Metadata } from "next";
import { Page } from "@/components/layout/Page";
import { requirePageAccess } from "@/lib/server/auth";
import { TicketDesk } from "./TicketDesk";

export const metadata: Metadata = { title: "Tickets" };

export default async function TicketsPage() {
  await requirePageAccess("/dashboard/samples/tickets");

  return (
    <Page
      width="full"
      title="Tickets"
      description="Select a ticket to read it, answer it or hand it over."
    >
      <TicketDesk />
    </Page>
  );
}
