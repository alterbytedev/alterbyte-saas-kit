"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, DataTable, Pagination } from "@/components/ui";
import { Plus, Pencil } from "lucide-react";
import { useCrudList } from "@/hooks";
import type { Product } from "@/lib/validation/product";

const PAGE_SIZE = 10;

const columns = [
  {
    key: "name",
    header: "Name",
    cell: (item: Product) => <span className="font-medium">{item.name}</span>,
  },
  { key: "description", header: "Description", cell: (item: Product) => item.description ?? "-" },
];

export default function ProductListPage() {
  const [currentPage, setCurrentPage] = useState(1);

  const {
    data: items,
    total,
    pageCount,
    isLoading,
  } = useCrudList<Product>("products", {
    page: currentPage,
    pageSize: PAGE_SIZE,
    sort: "createdAt",
    order: "desc",
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Products</h1>
        <Link href="/dashboard/products/create">
          <Button>
            <Plus className="mr-2 size-4" />
            Add Product
          </Button>
        </Link>
      </div>

      <DataTable
        columns={columns}
        data={items}
        isLoading={isLoading}
        emptyMessage="No products yet."
        getRowId={(item) => item.id}
        actions={(item) => (
          <Link href={`/dashboard/products/edit/${item.id}`}>
            <Button variant="ghost" size="sm">
              <Pencil className="size-4" />
            </Button>
          </Link>
        )}
      />

      <Pagination
        page={currentPage}
        pageCount={pageCount}
        total={total}
        pageSize={PAGE_SIZE}
        showingCount={items.length}
        onPrevious={() => setCurrentPage((p) => p - 1)}
        onNext={() => setCurrentPage((p) => p + 1)}
      />
    </div>
  );
}
