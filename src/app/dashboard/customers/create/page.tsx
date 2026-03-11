"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CustomerForm } from "@/components/dashboard/CustomerForm";
import type { CustomerInput } from "@/lib/validation/customer";

export default function CustomerCreatePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [formLoading, setFormLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(values: CustomerInput) {
    setFormLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to create customer");
      }
      await queryClient.invalidateQueries({ queryKey: ["customers"] });
      router.push("/dashboard/customers");
    } catch (err) {
      setFormLoading(false);
      setError(err instanceof Error ? err.message : "Failed to create customer");
    }
  }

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

      {error && <p className="text-sm text-destructive">{error}</p>}
      <CustomerForm mode="create" onSubmit={handleSubmit} formLoading={formLoading} />
    </div>
  );
}
