"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Download } from "lucide-react";
import {
  Button,
  ConfirmDialog,
  DataTable,
  Status,
  type DataTableColumn,
} from "@/components/ui";
import { downloadCsv } from "@/lib/csv";
import { formatDate } from "@/lib/utils";
import { invoices as initial, money, type Invoice } from "./data";

const statusText = { paid: "Paid", open: "Open", overdue: "Overdue" };
const statusTone = { paid: "success", open: "neutral", overdue: "destructive" } as const;

const columns: DataTableColumn<Invoice>[] = [
  {
    key: "id",
    header: "Invoice",
    className: "font-medium",
    mobile: "title",
    sortValue: (row) => row.id,
    cell: (row) => row.id,
  },
  {
    key: "customer",
    header: "Customer",
    mobile: "subtitle",
    sortValue: (row) => row.customer,
    cell: (row) => row.customer,
  },
  { key: "region", header: "Region", cell: (row) => row.region },
  {
    key: "status",
    header: "Status",
    mobile: "end-subtitle",
    cell: (row) => (
      <Status tone={statusTone[row.status]}>{statusText[row.status]}</Status>
    ),
  },
  {
    key: "due",
    header: "Due",
    sortValue: (row) => row.due.getTime(),
    cell: (row) => formatDate(row.due),
  },
  {
    key: "amount",
    header: "Amount",
    className: "text-right tabular-nums",
    mobile: "end",
    sortValue: (row) => row.amount,
    cell: (row) => money(row.amount),
  },
];

function exportRows(rows: Invoice[]) {
  downloadCsv("invoices.csv", [
    ["Invoice", "Customer", "Region", "Status", "Due", "Amount (USD)"],
    ...rows.map((row) => [
      row.id,
      row.customer,
      row.region,
      statusText[row.status],
      row.due.toISOString().slice(0, 10),
      row.amount,
    ]),
  ]);
}

export function InvoiceTable() {
  const [invoices, setInvoices] = useState(initial);
  const [deleting, setDeleting] = useState<{ ids: string[]; clear: () => void }>();

  return (
    <>
      <DataTable
        columns={columns}
        data={invoices}
        getRowId={(row) => row.id}
        emptyMessage="No invoices yet."
        searchText={(row) => `${row.id} ${row.customer}`}
        searchPlaceholder="Search invoice or customer"
        filters={[
          {
            key: "status",
            label: "Status",
            value: (row) => row.status,
            options: Object.entries(statusText).map(([value, label]) => ({ value, label })),
          },
        ]}
        pageSize={10}
        bulkActions={(ids, clear) => (
          <>
            <Button
              variant="outline"
              onClick={() => {
                setInvoices((prev) =>
                  prev.map((row) => (ids.includes(row.id) ? { ...row, status: "paid" } : row))
                );
                toast.success(`${ids.length} marked as paid`);
                clear();
              }}
            >
              Mark as paid
            </Button>
            <Button
              variant="outline"
              onClick={() => exportRows(invoices.filter((row) => ids.includes(row.id)))}
            >
              <Download />
              Export
            </Button>
            <Button variant="destructive" onClick={() => setDeleting({ ids, clear })}>
              Delete
            </Button>
          </>
        )}
      />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(undefined)}
        title="Delete invoices"
        description={`Delete ${deleting?.ids.length ?? 0} invoices? This cannot be undone.`}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={() => {
          setInvoices((prev) => prev.filter((row) => !deleting?.ids.includes(row.id)));
          deleting?.clear();
          toast.success("Invoices deleted");
        }}
      />
    </>
  );
}
