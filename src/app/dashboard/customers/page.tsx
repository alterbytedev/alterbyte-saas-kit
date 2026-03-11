"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Button,
} from "@/components/ui";
import { Plus, Pencil } from "lucide-react";
import type { Customer } from "@/lib/validation/customer";

const PAGE_SIZE = 10;

async function fetchCustomers(
  page: number,
  sort: string,
  order: "asc" | "desc"
): Promise<{ data: Customer[]; total: number }> {
  const start = (page - 1) * PAGE_SIZE;
  const end = start + PAGE_SIZE;
  const params = new URLSearchParams({
    _start: String(start),
    _end: String(end),
    _sort: sort,
    _order: order,
  });
  const res = await fetch(`/api/customers?${params}`);
  if (!res.ok) {
    throw new Error("Failed to fetch customers");
  }
  const data = (await res.json()) as Customer[];
  const total = parseInt(res.headers.get("x-total-count") ?? "0", 10);
  return { data, total };
}

export default function CustomerListPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const sort = "createdAt";
  const order = "desc" as const;

  const { data, isLoading } = useQuery({
    queryKey: ["customers", currentPage, sort, order],
    queryFn: () => fetchCustomers(currentPage, sort, order),
  });

  const customers = data?.data ?? [];
  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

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

      <div className="rounded-xl border border-border">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="font-medium">Name</TableHead>
              <TableHead className="font-medium">Email</TableHead>
              <TableHead className="font-medium">City</TableHead>
              <TableHead className="font-medium">Company</TableHead>
              <TableHead className="font-medium text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                  Loading...
                </TableCell>
              </TableRow>
            ) : customers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                  No customers yet.
                </TableCell>
              </TableRow>
            ) : (
              customers.map((customer) => (
                <TableRow key={customer.id} className="transition-colors hover:bg-muted/50">
                  <TableCell className="font-medium">{customer.name}</TableCell>
                  <TableCell>{customer.email}</TableCell>
                  <TableCell>{customer.city}</TableCell>
                  <TableCell>{customer.companyName}</TableCell>
                  <TableCell className="text-right">
                    <Link href={`/dashboard/customers/edit/${customer.id}`}>
                      <Button variant="ghost" size="sm">
                        <Pencil className="size-4" />
                      </Button>
                    </Link>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Showing {customers.length} of {total} customers
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={currentPage <= 1}
            onClick={() => setCurrentPage(currentPage - 1)}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={currentPage >= pageCount}
            onClick={() => setCurrentPage(currentPage + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
