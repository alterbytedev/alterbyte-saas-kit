import type { Metadata } from "next";
import { ErrorTable } from "@/components/dashboard/ErrorTable";
import { PageHeader } from "@/components/layout/PageHeader";
import { requirePageAccess } from "@/lib/server/auth";
import { listErrorIssues } from "@/lib/server/services/error.service";

export const metadata: Metadata = { title: "Errors" };

export default async function ErrorsPage() {
  await requirePageAccess("/dashboard/admin/errors");
  const issues = await listErrorIssues();

  return (
    <div className="space-y-4">
      <PageHeader
        title="Errors"
        description="What went wrong in the app, newest first. Open one to copy a report for an AI."
      />
      <ErrorTable issues={issues} />
    </div>
  );
}
