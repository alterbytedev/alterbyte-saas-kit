"use client";

import { useForm } from "@refinedev/core";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CustomerForm } from "@/components/dashboard/CustomerForm";

export default function CustomerEditPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const { query, onFinish, formLoading } = useForm({
    resource: "customers",
    action: "edit",
    id,
    redirect: false,
    onMutationSuccess: () => {
      router.push("/dashboard/customers");
    },
  });

  const customer = query?.data?.data;

  if (query?.isLoading && !customer) {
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

      <CustomerForm
        mode="edit"
        defaultValues={{
          name: customer.name,
          email: customer.email,
          city: customer.city,
          companyName: customer.companyName,
        }}
        onSubmit={onFinish}
        formLoading={formLoading}
      />
    </div>
  );
}
