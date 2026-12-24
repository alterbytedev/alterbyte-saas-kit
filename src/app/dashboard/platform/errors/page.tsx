import type { Metadata } from "next";
import { ErrorTable } from "@/components/dashboard/platform/ErrorTable";
import { PageHeader } from "@/components/layout/PageHeader";
import { requirePageAccess } from "@/lib/server/auth";

export const metadata: Metadata = { title: "Errors" };

export default async function ErrorsPage() {
  await requirePageAccess("/dashboard/platform/errors");

  return (
    <div className="space-y-4">
      <PageHeader
        title="Errors"
        description="What went wrong in the app, newest first. Open one to see the details."
      />
      <ErrorTable />
    </div>
  );
}
