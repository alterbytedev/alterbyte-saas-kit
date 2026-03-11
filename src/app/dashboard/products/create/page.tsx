"use client";

import { ProductForm } from "@/components/dashboard/ProductForm";
import { CrudPageLayout } from "@/components/dashboard/crud-page-layout";
import { useCrudCreate } from "@/hooks";
import type { ProductInput } from "@/lib/validation/product";

export default function ProductCreatePage() {
  const mutation = useCrudCreate<ProductInput>("products", {
    redirectTo: "/dashboard/products",
  });

  return (
    <CrudPageLayout
      title="Create Product"
      backHref="/dashboard/products"
      error={
        mutation.error instanceof Error
          ? mutation.error.message
          : mutation.error
            ? "Failed to create product"
            : null
      }
    >
      <ProductForm
        mode="create"
        onSubmit={(values) => mutation.mutate(values)}
        formLoading={mutation.isPending}
      />
    </CrudPageLayout>
  );
}
