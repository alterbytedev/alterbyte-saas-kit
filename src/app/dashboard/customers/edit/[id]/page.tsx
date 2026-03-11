"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CustomerForm } from "@/components/dashboard/CustomerForm";
import type { Customer, CustomerInput } from "@/lib/validation/customer";

async function fetchCustomer(id: string): Promise<Customer | null> {
  const res = await fetch(`/api/customers/${id}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Failed to fetch customer");
  return res.json();
}

export default function CustomerEditPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const queryClient = useQueryClient();

  const { data: customer, isLoading } = useQuery({
    queryKey: ["customers", id],
    queryFn: () => fetchCustomer(id),
    enabled: !!id,
  });

  const mutation = useMutation({
    mutationFn: async (values: CustomerInput) => {
      const res = await fetch(`/api/customers/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to update customer");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      router.push("/dashboard/customers");
    },
  });

  if (isLoading && !customer) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold">Edit Customer</h1>
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold">Edit Customer</h1>
        <p className="text-muted-foreground">Customer not found.</p>
        <Link href="/dashboard/customers">
          <Button>Back to list</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/customers">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="size-4" />
          </Button>
        </Link>
        <h1 className="text-2xl font-semibold">Edit Customer</h1>
      </div>

      {mutation.error && (
        <p className="text-sm text-destructive">
          {mutation.error instanceof Error ? mutation.error.message : "Failed to update customer"}
        </p>
      )}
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
    </div>
  );
}
