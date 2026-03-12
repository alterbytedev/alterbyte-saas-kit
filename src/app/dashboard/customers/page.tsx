"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, DataTable, Pagination } from "@/components/ui";
import { Plus, Pencil, Trash2, MessageCircle } from "lucide-react";
import { useCrudList, useCrudDelete } from "@/hooks";
import type { Customer } from "@/lib/validation/customer";

const PAGE_SIZE = 10;

const columns = [
  {
    key: "name",
    header: "Name",
    cell: (c: Customer) => <span className="font-medium">{c.name}</span>,
  },
  { key: "email", header: "Email", cell: (c: Customer) => c.email },
  { key: "city", header: "City", cell: (c: Customer) => c.city },
  { key: "companyName", header: "Company", cell: (c: Customer) => c.companyName },
];

export default function CustomerListPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const deleteMutation = useCrudDelete("customers");
  const displayName = (name: string) => alert(`Hello, ${name}`);

  const {
    data: customers,
    total,
    pageCount,
    isLoading,
  } = useCrudList<Customer>("customers", {
    page: currentPage,
    pageSize: PAGE_SIZE,
    sort: "createdAt",
    order: "desc",
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Customers</h1>
        <Link href="/dashboard/customers/create">
          <Button>
            <Plus className="mr-2 size-4" />
            Add Customer
          </Button>
        </Link>
      </div>

      <DataTable
        columns={columns}
        data={customers}
        isLoading={isLoading}
        emptyMessage="No customers yet."
        getRowId={(c) => c.id}
        actions={(customer) => (
          <div className="flex items-center justify-end gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => displayName(customer.name)}
              title={`Hello, ${customer.name}`}
            >
              <MessageCircle className="size-4" />
              <span className="ml-2">Custom Function</span>
            </Button>
            <Link href={`/dashboard/customers/edit/${customer.id}`}>
              <Button variant="ghost" size="sm">
                <Pencil className="size-4" />
              </Button>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (confirm(`Delete "${customer.name}"? This cannot be undone.`)) {
                  deleteMutation.mutate(customer.id);
                }
              }}
              disabled={deleteMutation.isPending}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        )}
      />

      <Pagination
        page={currentPage}
        pageCount={pageCount}
        total={total}
        pageSize={PAGE_SIZE}
        showingCount={customers.length}
        onPrevious={() => setCurrentPage((p) => p - 1)}
        onNext={() => setCurrentPage((p) => p + 1)}
      />
    </div>
  );
}
