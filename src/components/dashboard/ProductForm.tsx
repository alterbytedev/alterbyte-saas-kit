"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Input, FormField } from "@/components/ui";
import Link from "next/link";
import { productSchema, type ProductInput } from "@/lib/validation/product";
import type { Product } from "@/lib/validation/product";

interface ProductFormProps {
  mode: "create" | "edit";
  defaultValues?: Partial<Pick<Product, "name" | "description">>;
  onSubmit: (values: ProductInput) => void;
  formLoading: boolean;
}

export function ProductForm({
  mode,
  defaultValues,
  onSubmit,
  formLoading,
}: ProductFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProductInput>({
    resolver: zodResolver(productSchema),
    defaultValues: defaultValues
      ? {
          name: defaultValues.name ?? "",
          description: defaultValues.description ?? undefined,
        }
      : {
          name: "",
          description: "",
        },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="max-w-md space-y-4">
      <FormField id="name" label="Name" error={errors.name?.message}>
        <Input id="name" {...register("name")} />
      </FormField>
      <FormField id="description" label="Description" error={errors.description?.message}>
        <Input id="description" {...register("description")} />
      </FormField>
      <div className="flex gap-2">
        <Button type="submit" disabled={formLoading}>
          {formLoading ? (mode === "create" ? "Creating..." : "Saving...") : mode === "create" ? "Create" : "Save"}
        </Button>
        <Link href="/dashboard/example-features/products">
          <Button type="button" variant="outline">
            Cancel
          </Button>
        </Link>
      </div>
    </form>
  );
}
