"use client";

import { useEffect, useRef, useState } from "react";
import { useCrudList } from "./use-crud-list";
import type { TableSort } from "./use-table-view";

const SEARCH_DELAY_MS = 300;

export interface ServerTableOptions {
  pageSize?: number;
  /** Order without a choice in the table. The API must allow the key. */
  sort?: TableSort;
}

/**
 * State of a `ServerTable`: search, filters, order and page of a list that the
 * API reads from the database. `resource` is the address below `/api`. The same
 * shape as `useTableView`, which does it for rows already in the browser.
 */
export function useServerTable<T>(
  resource: string,
  { pageSize = 20, sort: standard = { key: "createdAt", descending: true } }: ServerTableOptions = {}
) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [filterValues, setFilterValues] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<TableSort | null>(null);
  const [page, setPage] = useState(1);

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const { key, descending } = sort ?? standard;
  const list = useCrudList<T>(resource, {
    page,
    pageSize,
    sort: key,
    order: descending ? "desc" : "asc",
    search,
    filters: filterValues,
  });

  // Deleting the last row of the last page leaves the page past the end.
  if (list.isSuccess && !list.isPlaceholderData && page > list.pageCount) setPage(list.pageCount);

  return {
    visibleRows: list.data,
    total: list.total,
    pageSize,
    query,
    filterValues,
    sort,
    page,
    pageCount: list.pageCount,
    isLoading: list.isLoading,
    /** The rows of before are shown while new ones are on their way. */
    isUpdating: list.isPlaceholderData,
    error: list.error,
    setPage,
    /** Asks the server once the person stops typing. */
    search(value: string) {
      setQuery(value);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        setSearch(value);
        setPage(1);
      }, SEARCH_DELAY_MS);
    },
    filter(name: string, value: string) {
      setFilterValues((prev) => ({ ...prev, [name]: value }));
      setPage(1);
    },
    toggleSort(name: string) {
      setSort((prev) =>
        prev?.key !== name
          ? { key: name, descending: false }
          : prev.descending
            ? null
            : { key: name, descending: true }
      );
      setPage(1);
    },
  };
}
