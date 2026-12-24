"use client";

import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { useTableView, type TableSort } from "@/hooks/use-table-view";
import { cn } from "@/lib/utils";
import { Checkbox } from "./checkbox";
import { DataTableToolbar, type DataTableFilter } from "./data-table-toolbar";
import { Button } from "./button";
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
  /** In a `ServerTable`: makes the header sort by `key`. The API must allow it. */
  sortable?: boolean;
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
  /**
   * Adds a checkbox to each row. While rows are ticked, these buttons replace
   * the toolbar. Call `clear` after the action is done.
   */
  bulkActions?: (checkedIds: string[], clear: () => void) => ReactNode;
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
export function DataTable<T>(props: DataTableProps<T>) {
  const { columns, data, searchText, filters, pageSize } = props;
  const view = useTableView({
    rows: data,
    searchText,
    filters,
    pageSize,
    sortValues: Object.fromEntries(columns.map((c) => [c.key, c.sortValue])),
  });
  return <TableFrame {...props} view={view} hasSearch={searchText !== undefined} isNarrowed={data.length > 0} />;
}

type View<T> = Omit<ReturnType<typeof useTableView<T>>, "setPage"> & { setPage: (page: number) => void };

export interface TableFrameProps<T> extends Omit<DataTableProps<T>, "searchText" | "filters"> {
  view: View<T>;
  filters?: Omit<DataTableFilter<T>, "value">[];
  hasSearch?: boolean;
  /** A search or filter is on, so an empty table does not mean that there is nothing. */
  isNarrowed?: boolean;
  isUpdating?: boolean;
}

/** What `DataTable` and `ServerTable` look like. They only differ in who searches, sorts and pages. */
export function TableFrame<T>({
  view,
  hasSearch = false,
  isNarrowed = false,
  isUpdating = false,
  columns,
  data,
  getRowId,
  isLoading = false,
  emptyMessage = "No data yet.",
  searchPlaceholder = "Search",
  filters,
  pageSize,
  onRowSelect,
  selectedId,
  bulkActions,
  actions,
  actionsHeader = "Actions",
  className,
}: TableFrameProps<T>) {
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  // Rows that left the data (deleted, refreshed) stop counting as ticked.
  const checkedIds = data.map(getRowId).filter((id) => ticked.has(id));
  const pageIds = view.visibleRows.map(getRowId);
  const pageChecked = pageIds.filter((id) => ticked.has(id)).length;

  function tick(ids: string[], on: boolean) {
    setTicked((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  const colCount = columns.length + (actions ? 1 : 0) + (bulkActions ? 1 : 0);
  const listOnPhone = columns.some((c) => c.mobile);
  const cellClass = (column: DataTableColumn<T>) =>
    cn(
      column.className,
      // "!" because the base cell sets a height of its own on touch screens.
      listOnPhone && "max-sm:block max-sm:h-auto! max-sm:p-0",
      listOnPhone && mobileCell[column.mobile ?? "hidden"]
    );

  return (
    <div className={cn("min-w-0 space-y-3", className)}>
      {bulkActions && checkedIds.length > 0 && (
        <div className="flex min-h-8 flex-wrap items-center gap-2">
          <p className="mr-2 font-medium" aria-live="polite">
            {checkedIds.length} selected
          </p>
          {bulkActions(checkedIds, () => setTicked(new Set()))}
          <Button variant="ghost" onClick={() => setTicked(new Set())}>
            Clear selection
          </Button>
        </div>
      )}
      {(hasSearch || filters) && checkedIds.length === 0 && (
        <DataTableToolbar
          view={view}
          filters={filters}
          searchPlaceholder={hasSearch ? searchPlaceholder : undefined}
        />
      )}
      <div
        aria-busy={isUpdating || undefined}
        className={cn("overflow-hidden rounded-lg border border-border transition-opacity", isUpdating && "opacity-60")}
      >
        <Table stacked={!listOnPhone} className={cn(listOnPhone && "max-sm:block")}>
          <TableHeader className={cn(listOnPhone && "max-sm:sr-only")}>
            <TableRow>
              {bulkActions && (
                <TableHead className="w-8 pr-0">
                  <Checkbox
                    aria-label="Select all rows on this page"
                    className="block"
                    checked={pageChecked > 0 && pageChecked === pageIds.length}
                    indeterminate={pageChecked > 0 && pageChecked < pageIds.length}
                    onChange={(event) => tick(pageIds, event.target.checked)}
                  />
                </TableHead>
              )}
              {columns.map((column) => (
                <TableHead
                  key={column.key}
                  className={column.className}
                  aria-sort={
                    column.sortValue || column.sortable ? ariaSort(view.sort, column.key) : undefined
                  }
                >
                  {column.sortValue || column.sortable ? (
                    <SortButton
                      label={column.header}
                      direction={ariaSort(view.sort, column.key)}
                      onClick={() => view.toggleSort(column.key)}
                    />
                  ) : (
                    column.header || <span className="sr-only">Actions</span>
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
                  {isNarrowed ? "Nothing matches your search." : emptyMessage}
                </TableCell>
              </TableRow>
            )}
            {!isLoading &&
              view.visibleRows.map((item) => {
                const id = getRowId(item);
                return (
                  <TableRow
                    key={id}
                    data-state={
                      id === selectedId || ticked.has(id) ? "selected" : undefined
                    }
                    onClick={onRowSelect && (() => onRowSelect(item))}
                    className={cn(
                      onRowSelect && "cursor-pointer",
                      listOnPhone &&
                        "max-sm:grid max-sm:min-h-14 max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:content-center max-sm:gap-x-4 max-sm:px-3 max-sm:py-2",
                      bulkActions && "max-sm:relative max-sm:pl-11!"
                    )}
                  >
                    {bulkActions && (
                      <TableCell
                        className="w-8 pr-0 max-sm:absolute max-sm:inset-y-0 max-sm:left-0 max-sm:flex max-sm:h-auto! max-sm:items-center"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <Checkbox
                          aria-label={columns[0].sortValue ? `Select ${columns[0].sortValue(item)}` : "Select row"}
                          className="block"
                          checked={ticked.has(id)}
                          onChange={(event) => tick([id], event.target.checked)}
                        />
                      </TableCell>
                    )}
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
                        <div className="inline-flex gap-1">{actions(item)}</div>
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
      className="-mx-1 inline-flex h-6 cursor-pointer pointer-coarse:h-9 items-center gap-1 rounded-sm px-1 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
    >
      {label}
      <Icon className="size-3" aria-hidden="true" />
    </button>
  );
}
