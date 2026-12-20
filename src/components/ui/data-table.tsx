"use client";

import type { ReactNode } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./table";
import { cn } from "@/lib/utils";

export interface DataTableColumn<T> {
  key: string;
  header: string;
  cell: (item: T) => ReactNode;
  className?: string;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  isLoading?: boolean;
  emptyMessage?: string;
  getRowId: (item: T) => string;
  actions?: (item: T) => ReactNode;
  actionsHeader?: string;
  className?: string;
}

export function DataTable<T>({
  columns,
  data,
  isLoading = false,
  emptyMessage = "No data yet.",
  getRowId,
  actions,
  actionsHeader = "Actions",
  className,
}: DataTableProps<T>) {
  const hasActions = !!actions;
  const colCount = columns.length + (hasActions ? 1 : 0);

  return (
    <div className={cn("rounded-xl border border-border", className)}>
      <Table stacked>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {columns.map((col) => (
              <TableHead
                key={col.key}
                className={cn("font-medium", col.className)}
              >
                {col.header}
              </TableHead>
            ))}
            {hasActions && (
              <TableHead className="font-medium text-right">
                {actionsHeader}
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={i} className="hover:bg-transparent">
                {Array.from({ length: colCount }).map((_, j) => (
                  <TableCell key={j}>
                    <div className="h-4 w-full max-w-30 animate-pulse rounded bg-muted" />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : data.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={colCount}
                className="justify-center! py-8 text-center! text-muted-foreground"
              >
                {emptyMessage}
              </TableCell>
            </TableRow>
          ) : (
            data.map((item) => (
              <TableRow
                key={getRowId(item)}
                className="transition-colors hover:bg-muted/50"
              >
                {columns.map((col) => (
                  <TableCell
                    key={col.key}
                    label={col.header}
                    className={col.className}
                  >
                    {col.cell(item)}
                  </TableCell>
                ))}
                {hasActions && (
                  <TableCell label={actionsHeader} className="text-right">
                    {actions(item)}
                  </TableCell>
                )}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
