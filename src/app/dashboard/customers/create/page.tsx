"use client";

import { CustomerForm } from "@/components/dashboard/CustomerForm";
import { CrudPageLayout } from "@/components/dashboard/crud-page-layout";
import { useCrudCreate } from "@/hooks";
import type { CustomerInput } from "@/lib/validation/customer";

export default function CustomerCreatePage() {
  const mutation = useCrudCreate<CustomerInput>("customers", {
    redirectTo: "/dashboard/customers",
  });

  return (
    <CrudPageLayout
      title="Create Customer"
      backHref="/dashboard/customers"
      error={
        mutation.error instanceof Error
          ? mutation.error.message
          : mutation.error
            ? "Failed to create customer"
            : null
      }
    >
      <CustomerForm
        mode="create"
        onSubmit={(values) => mutation.mutate(values)}
        formLoading={mutation.isPending}
      />
    </CrudPageLayout>
  );
}
