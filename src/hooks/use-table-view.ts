"use client";

import { useState } from "react";

export interface TableViewOptions<T> {
  rows: T[];
  /** Text a row is searched by. */
  searchText?: (row: T) => string;
  filters?: { key: string; value: (row: T) => string }[];
  sortValues?: Record<string, ((row: T) => string | number) | undefined>;
  pageSize?: number;
}

export interface TableSort {
  key: string;
  descending: boolean;
}

/** Search, filter, sort and page a list that is already in the browser. */
export function useTableView<T>({
  rows,
  searchText,
  filters = [],
  sortValues = {},
  pageSize = Infinity,
}: TableViewOptions<T>) {
  const [query, setQuery] = useState("");
  const [filterValues, setFilterValues] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<TableSort | null>(null);
  const [requestedPage, setPage] = useState(1);

  const needle = query.trim().toLowerCase();
  const matches = rows.filter(
    (row) =>
      (!needle || !searchText || searchText(row).toLowerCase().includes(needle)) &&
      filters.every((f) => !filterValues[f.key] || f.value(row) === filterValues[f.key])
  );

  const sortValue = sort && sortValues[sort.key];
  if (sort && sortValue) {
    const direction = sort.descending ? -1 : 1;
    matches.sort((a, b) => {
      const [x, y] = [sortValue(a), sortValue(b)];
      const order =
        typeof x === "string" ? x.localeCompare(String(y)) : x - Number(y);
      return order * direction;
    });
  }

  const pageCount = Math.max(1, Math.ceil(matches.length / pageSize));
  // Deleting or filtering rows can leave the current page past the end.
  const page = Math.min(requestedPage, pageCount);
  const start = pageSize === Infinity ? 0 : (page - 1) * pageSize;

  return {
    visibleRows: matches.slice(start, start + pageSize),
    total: matches.length,
    query,
    filterValues,
    sort,
    page,
    pageCount,
    setPage,
    search(value: string) {
      setQuery(value);
      setPage(1);
    },
    filter(key: string, value: string) {
      setFilterValues((prev) => ({ ...prev, [key]: value }));
      setPage(1);
    },
    toggleSort(key: string) {
      setSort((prev) =>
        prev?.key !== key
          ? { key, descending: false }
          : prev.descending
            ? null
            : { key, descending: true }
      );
    },
  };
}
