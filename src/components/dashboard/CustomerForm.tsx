"use client";

import { Button, Input, Label } from "@/components/ui";
import Link from "next/link";
import type { Customer } from "@/lib/validation/customer";

interface CustomerFormProps {
  mode: "create" | "edit";
  defaultValues?: Partial<Pick<Customer, "name" | "email" | "city" | "companyName">>;
  onSubmit: (values: { name: string; email: string; city: string; companyName: string }) => void;
  formLoading: boolean;
}

export function CustomerForm({
  mode,
  defaultValues,
  onSubmit,
  formLoading,
}: CustomerFormProps) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.target as HTMLFormElement;
        const formData = new FormData(form);
        onSubmit({
          name: String(formData.get("name")),
          email: String(formData.get("email")),
          city: String(formData.get("city")),
          companyName: String(formData.get("companyName")),
        });
      }}
      className="max-w-md space-y-4"
    >
      <div className="space-y-2">
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          name="name"
          defaultValue={defaultValues?.name}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          defaultValue={defaultValues?.email}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="city">City</Label>
        <Input
          id="city"
          name="city"
          defaultValue={defaultValues?.city}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="companyName">Company Name</Label>
        <Input
          id="companyName"
          name="companyName"
          defaultValue={defaultValues?.companyName}
          required
        />
      </div>
      <div className="flex gap-2">
        <Button type="submit" disabled={formLoading}>
          {formLoading ? (mode === "create" ? "Creating..." : "Saving...") : mode === "create" ? "Create" : "Save"}
        </Button>
        <Link href="/dashboard/customers">
          <Button type="button" variant="outline">
            Cancel
          </Button>
        </Link>
      </div>
    </form>
  );
}
