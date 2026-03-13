"use client";

import { useParams } from "next/navigation";
import { Button } from "@/components/ui";
import Link from "next/link";
import { ProductForm } from "@/components/dashboard/ProductForm";
import { CrudPageLayout } from "@/components/dashboard/crud-page-layout";
import { useCrudSingle, useCrudUpdate } from "@/hooks";
import type { Product, ProductInput } from "@/lib/validation/product";

export default function ProductEditPage() {
  const params = useParams();
  const id = (params.id as string) ?? null;

  const { data: item, isLoading, isError } = useCrudSingle<Product>("products", id);
  const mutation = useCrudUpdate<ProductInput>("products", id ?? "", {
    redirectTo: "/dashboard/example-features/products",
  });

  if (isLoading && !item) {
    return (
      <CrudPageLayout title="Edit Product" backHref="/dashboard/example-features/products">
        <p className="text-muted-foreground">Loading...</p>
      </CrudPageLayout>
    );
  }

  if ((!item && !isLoading) || isError) {
    return (
      <CrudPageLayout title="Edit Product" backHref="/dashboard/example-features/products">
        <p className="text-muted-foreground">Product not found.</p>
        <Link href="/dashboard/example-features/products">
          <Button>Back to list</Button>
        </Link>
      </CrudPageLayout>
    );
  }

  if (!item) return null;

  return (
    <CrudPageLayout
      title="Edit Product"
      backHref="/dashboard/example-features/products"
      error={
        mutation.error instanceof Error
          ? mutation.error.message
          : mutation.error
            ? "Failed to update product"
            : null
      }
    >
      <ProductForm
        mode="edit"
        defaultValues={{
          name: item.name,
          description: item.description ?? undefined,
        }}
        onSubmit={(values) => mutation.mutate(values)}
        formLoading={mutation.isPending}
      />
    </CrudPageLayout>
  );
}
