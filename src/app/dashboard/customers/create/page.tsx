"use client";

import { useForm } from "@refinedev/core";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CustomerForm } from "@/components/dashboard/CustomerForm";

export default function CustomerCreatePage() {
  const router = useRouter();
  const { onFinish, formLoading } = useForm({
    resource: "customers",
    action: "create",
    redirect: false,
    onMutationSuccess: () => {
      router.push("/dashboard/customers");
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/customers">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="size-4" />
          </Button>
        </Link>
        <h1 className="text-2xl font-semibold">Create Customer</h1>
      </div>

      <CustomerForm
        mode="create"
        onSubmit={onFinish}
        formLoading={formLoading}
      />
    </div>
  );
}
