import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { requirePageAccess } from "@/lib/server/auth";
import { TicketDesk } from "./TicketDesk";

export const metadata: Metadata = { title: "Tickets" };

export default async function TicketsPage() {
  await requirePageAccess("/dashboard/samples/tickets");

  return (
    <div className="space-y-4">
      <PageHeader
        title="Tickets"
        description="Select a ticket to read it, answer it or hand it over."
      />
      <TicketDesk />
    </div>
  );
}
