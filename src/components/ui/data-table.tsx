"use client";

import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { useTableView, type TableSort } from "@/hooks/use-table-view";
import { cn } from "@/lib/utils";
import { DataTableToolbar, type DataTableFilter } from "./data-table-toolbar";
import { Pagination } from "./pagination";
import { Skeleton } from "./skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./table";

export type { DataTableFilter } from "./data-table-toolbar";

export interface DataTableColumn<T> {
  key: string;
  header: string;
  cell: (item: T) => ReactNode;
  className?: string;
  /** Makes the header sort by this value. */
  sortValue?: (item: T) => string | number;
  /**
   * Place in the two-line phone row. Without it on any column, phones show
   * every column as a label and value.
   */
  mobile?: keyof typeof mobileCell;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  getRowId: (item: T) => string;
  isLoading?: boolean;
  emptyMessage?: string;
  /** Adds a search box over this text. */
  searchText?: (item: T) => string;
  searchPlaceholder?: string;
  filters?: DataTableFilter<T>[];
  pageSize?: number;
  /** Makes rows selectable. The first column becomes the keyboard target. */
  onRowSelect?: (item: T) => void;
  selectedId?: string;
  actions?: (item: T) => ReactNode;
  actionsHeader?: string;
  className?: string;
}

const mobileCell = {
  title: "max-sm:col-start-1 max-sm:row-start-1 max-sm:font-medium",
  subtitle:
    "max-sm:col-start-1 max-sm:row-start-2 max-sm:truncate max-sm:text-muted-foreground",
  end: "max-sm:col-start-2 max-sm:row-start-1 max-sm:text-right",
  "end-subtitle":
    "max-sm:col-start-2 max-sm:row-start-2 max-sm:text-right max-sm:text-xs",
  hidden: "max-sm:hidden",
};

function ariaSort(sort: TableSort | null, key: string) {
  if (sort?.key !== key) return "none";
  return sort.descending ? "descending" : "ascending";
}

/** Table for every list in the product: search, filters, sorting and paging by props. */
export function DataTable<T>({
  columns,
  data,
  getRowId,
  isLoading = false,
  emptyMessage = "No data yet.",
  searchText,
  searchPlaceholder = "Search",
  filters,
  pageSize,
  onRowSelect,
  selectedId,
  actions,
  actionsHeader = "Actions",
  className,
}: DataTableProps<T>) {
  const view = useTableView({
    rows: data,
    searchText,
    filters,
    pageSize,
    sortValues: Object.fromEntries(columns.map((c) => [c.key, c.sortValue])),
  });
  const colCount = columns.length + (actions ? 1 : 0);
  const listOnPhone = columns.some((c) => c.mobile);
  const cellClass = (column: DataTableColumn<T>) =>
    cn(
      column.className,
      listOnPhone && "max-sm:block max-sm:h-auto max-sm:p-0",
      listOnPhone && mobileCell[column.mobile ?? "hidden"]
    );

  return (
    <div className={cn("min-w-0 space-y-3", className)}>
      {(searchText || filters) && (
        <DataTableToolbar
          view={view}
          filters={filters}
          searchPlaceholder={searchText && searchPlaceholder}
        />
      )}
      <div className="overflow-hidden rounded-lg border border-border">
        <Table stacked={!listOnPhone} className={cn(listOnPhone && "max-sm:block")}>
          <TableHeader className={cn(listOnPhone && "max-sm:sr-only")}>
            <TableRow>
              {columns.map((column) => (
                <TableHead
                  key={column.key}
                  className={column.className}
                  aria-sort={
                    column.sortValue && ariaSort(view.sort, column.key)
                  }
                >
                  {column.sortValue ? (
                    <SortButton
                      label={column.header}
                      direction={ariaSort(view.sort, column.key)}
                      onClick={() => view.toggleSort(column.key)}
                    />
                  ) : (
                    column.header
                  )}
                </TableHead>
              ))}
              {actions && (
                <TableHead className="text-right">{actionsHeader}</TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody className={cn(listOnPhone && "max-sm:block")}>
            {isLoading &&
              Array.from({ length: 5 }, (_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: colCount }, (_, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-4 w-full max-w-30" />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            {!isLoading && view.total === 0 && (
              <TableRow>
                <TableCell
                  colSpan={colCount}
                  className="justify-center! py-8 text-center! text-muted-foreground"
                >
                  {data.length === 0 ? emptyMessage : "Nothing matches your search."}
                </TableCell>
              </TableRow>
            )}
            {!isLoading &&
              view.visibleRows.map((item) => {
                const id = getRowId(item);
                return (
                  <TableRow
                    key={id}
                    data-state={id === selectedId ? "selected" : undefined}
                    onClick={onRowSelect && (() => onRowSelect(item))}
                    className={cn(
                      onRowSelect && "cursor-pointer",
                      listOnPhone &&
                        "max-sm:grid max-sm:min-h-14 max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:content-center max-sm:gap-x-4 max-sm:px-3 max-sm:py-2"
                    )}
                  >
                    {columns.map((column, index) => (
                      <TableCell
                        key={column.key}
                        label={column.header}
                        className={cellClass(column)}
                      >
                        {onRowSelect && index === 0 ? (
                          // The click bubbles to the row, which selects it.
                          <button
                            type="button"
                            className="max-w-full cursor-pointer truncate rounded-sm text-left font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            {column.cell(item)}
                          </button>
                        ) : (
                          column.cell(item)
                        )}
                      </TableCell>
                    ))}
                    {actions && (
                      <TableCell label={actionsHeader} className="text-right">
                        {actions(item)}
                      </TableCell>
                    )}
                  </TableRow>
                );
              })}
          </TableBody>
        </Table>
      </div>
      {pageSize !== undefined && view.total > pageSize && (
        <Pagination
          page={view.page}
          pageCount={view.pageCount}
          pageSize={pageSize}
          total={view.total}
          onPrevious={() => view.setPage(view.page - 1)}
          onNext={() => view.setPage(view.page + 1)}
        />
      )}
    </div>
  );
}

function SortButton({
  label,
  direction,
  onClick,
}: {
  label: string;
  direction: "none" | "ascending" | "descending";
  onClick: () => void;
}) {
  const Icon = { none: ChevronsUpDown, ascending: ArrowUp, descending: ArrowDown }[
    direction
  ];
  return (
    <button
      type="button"
      onClick={onClick}
      className="-mx-1 inline-flex h-6 cursor-pointer items-center gap-1 rounded-sm px-1 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
    >
      {label}
      <Icon className="size-3" aria-hidden="true" />
    </button>
  );
}
