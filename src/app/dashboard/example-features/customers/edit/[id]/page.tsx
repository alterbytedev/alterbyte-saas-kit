"use client";

import { useParams } from "next/navigation";
import { Button } from "@/components/ui";
import Link from "next/link";
import { CustomerForm } from "@/components/dashboard/CustomerForm";
import { CrudPageLayout } from "@/components/dashboard/crud-page-layout";
import { useCrudSingle, useCrudUpdate } from "@/hooks";
import type { Customer, CustomerInput } from "@/lib/validation/customer";

export default function CustomerEditPage() {
  const params = useParams();
  const id = (params.id as string) ?? null;

  const { data: customer, isLoading, isError } = useCrudSingle<Customer>("customers", id);
  const mutation = useCrudUpdate<CustomerInput>("customers", id ?? "", {
    redirectTo: "/dashboard/example-features/customers",
  });

  if (isLoading && !customer) {
    return (
      <CrudPageLayout title="Edit Customer" backHref="/dashboard/example-features/customers">
        <p className="text-muted-foreground">Loading...</p>
      </CrudPageLayout>
    );
  }

  if ((!customer && !isLoading) || isError) {
    return (
      <CrudPageLayout title="Edit Customer" backHref="/dashboard/example-features/customers">
        <p className="text-muted-foreground">Customer not found.</p>
        <Link href="/dashboard/example-features/customers">
          <Button>Back to list</Button>
        </Link>
      </CrudPageLayout>
    );
  }

  if (!customer) return null;

  return (
    <CrudPageLayout
      title="Edit Customer"
      backHref="/dashboard/example-features/customers"
      error={
        mutation.error instanceof Error
          ? mutation.error.message
          : mutation.error
            ? "Failed to update customer"
            : null
      }
    >
      <CustomerForm
        mode="edit"
        defaultValues={{
          name: customer.name,
          email: customer.email,
          city: customer.city,
          companyName: customer.companyName,
        }}
        onSubmit={(values) => mutation.mutate(values)}
        formLoading={mutation.isPending}
      />
    </CrudPageLayout>
  );
}
