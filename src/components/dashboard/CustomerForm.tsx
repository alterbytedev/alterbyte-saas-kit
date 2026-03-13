"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Input, FormField } from "@/components/ui";
import Link from "next/link";
import { customerSchema, type CustomerInput } from "@/lib/validation/customer";
import type { Customer } from "@/lib/validation/customer";

interface CustomerFormProps {
  mode: "create" | "edit";
  defaultValues?: Partial<Pick<Customer, "name" | "email" | "city" | "companyName">>;
  onSubmit: (values: CustomerInput) => void;
  formLoading: boolean;
}

export function CustomerForm({
  mode,
  defaultValues,
  onSubmit,
  formLoading,
}: CustomerFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CustomerInput>({
    resolver: zodResolver(customerSchema),
    defaultValues: defaultValues ?? {
      name: "",
      email: "",
      city: "",
      companyName: "",
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="max-w-md space-y-4">
      <FormField id="name" label="Name" error={errors.name?.message}>
        <Input id="name" {...register("name")} />
      </FormField>
      <FormField id="email" label="Email" error={errors.email?.message}>
        <Input id="email" type="email" {...register("email")} />
      </FormField>
      <FormField id="city" label="City" error={errors.city?.message}>
        <Input id="city" {...register("city")} />
      </FormField>
      <FormField id="companyName" label="Company Name" error={errors.companyName?.message}>
        <Input id="companyName" {...register("companyName")} />
      </FormField>
      <div className="flex gap-2">
        <Button type="submit" disabled={formLoading}>
          {formLoading ? (mode === "create" ? "Creating..." : "Saving...") : mode === "create" ? "Create" : "Save"}
        </Button>
        <Link href="/dashboard/example-features/customers">
          <Button type="button" variant="outline">
            Cancel
          </Button>
        </Link>
      </div>
    </form>
  );
}
