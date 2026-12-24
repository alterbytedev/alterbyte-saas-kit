import type { Metadata } from "next";
import { Page } from "@/components/layout/Page";
import { requirePageAccess } from "@/lib/server/auth";
import { ProjectForm } from "./ProjectForm";

export const metadata: Metadata = { title: "Forms" };

export default async function FormsPage() {
  await requirePageAccess("/dashboard/samples/forms");

  return (
    <Page
      width="narrow"
      title="Edit project"
      description="Clear a field or set the end date before the start date to see the errors."
    >
      <ProjectForm />
    </Page>
  );
}
