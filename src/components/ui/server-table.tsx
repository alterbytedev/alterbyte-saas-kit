"use client";

import type { ReactNode } from "react";
import type { useServerTable } from "@/hooks/use-server-table";
import { Callout } from "./callout";
import { TableFrame, type TableFrameProps } from "./data-table";

interface ServerTableProps<T> extends Omit<TableFrameProps<T>, "view" | "data" | "isLoading" | "isUpdating" | "pageSize"> {
  /** From `useServerTable`. */
  list: ReturnType<typeof useServerTable<T>>;
  /** Shown instead of the table when there is no record at all, usually an `EmptyState`. */
  empty?: ReactNode;
}

/**
 * `DataTable` for lists that keep growing: the API searches, filters, sorts and
 * pages in the database, so it stays fast with thousands of rows. A column sorts
 * by its `key` with `sortable`.
 */
export function ServerTable<T>({ list, empty, ...props }: ServerTableProps<T>) {
  if (list.error) return <Callout variant="destructive">{list.error.message}</Callout>;

  const isNarrowed = list.query !== "" || Object.values(list.filterValues).some(Boolean);
  if (empty && !list.isLoading && !list.isUpdating && list.total === 0 && !isNarrowed) return empty;

  return (
    <TableFrame
      {...props}
      view={list}
      data={list.visibleRows}
      isLoading={list.isLoading}
      isUpdating={list.isUpdating}
      isNarrowed={isNarrowed}
      pageSize={list.pageSize}
    />
  );
}
