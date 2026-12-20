import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { ProjectForm } from "./ProjectForm";

export const metadata: Metadata = { title: "Forms" };

export default function FormsPage() {
  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Edit project"
        description="Clear a field or set the end date before the start date to see the errors."
      />
      <ProjectForm />
    </div>
  );
}
