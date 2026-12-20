import type { ReactNode } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { FormError } from "@/components/ui/form-field";

export interface CrudPageLayoutProps {
  title: string;
  backHref: string;
  error?: string | null;
  children: ReactNode;
}

export function CrudPageLayout({
  title,
  backHref,
  error,
  children,
}: CrudPageLayoutProps) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} backHref={backHref} />
      <FormError message={error} />
      {children}
    </div>
  );
}
