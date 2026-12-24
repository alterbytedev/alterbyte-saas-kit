import type { Metadata } from "next";
import { ErrorTable } from "@/components/dashboard/platform/ErrorTable";
import { Page } from "@/components/layout/Page";
import { requirePageAccess } from "@/lib/server/auth";

export const metadata: Metadata = { title: "Errors" };

export default async function ErrorsPage() {
  await requirePageAccess("/dashboard/platform/errors");

  return (
    <Page
      width="full"
      title="Errors"
      description="What went wrong in the app, newest first. Open one to see the details."
    >
      <ErrorTable />
    </Page>
  );
}
