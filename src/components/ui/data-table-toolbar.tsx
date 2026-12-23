"use client";

import { Search } from "lucide-react";
import type { useTableView } from "@/hooks/use-table-view";
import { Input } from "./input";
import { NativeSelect, NativeSelectOption } from "./native-select";

export interface DataTableFilter<T> {
  key: string;
  label: string;
  options: { value: string; label: string }[];
  value: (item: T) => string;
}

interface DataTableToolbarProps<T> {
  view: Pick<ReturnType<typeof useTableView<T>>, "query" | "filterValues" | "total" | "search" | "filter">;
  filters?: Omit<DataTableFilter<T>, "value">[];
  /** Leave out to hide the search box. */
  searchPlaceholder?: string;
}

/** Search box, filters and result count above a DataTable. */
export function DataTableToolbar<T>({
  view,
  filters = [],
  searchPlaceholder,
}: DataTableToolbarProps<T>) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {searchPlaceholder && (
        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            aria-label={searchPlaceholder}
            placeholder={searchPlaceholder}
            value={view.query}
            onChange={(event) => view.search(event.target.value)}
            className="pl-8"
          />
        </div>
      )}
      {filters.map((filter) => (
        <NativeSelect
          key={filter.key}
          aria-label={filter.label}
          value={view.filterValues[filter.key] ?? ""}
          onChange={(event) => view.filter(filter.key, event.target.value)}
          className="max-sm:flex-1 max-sm:basis-[40%]"
        >
          <NativeSelectOption value="">{filter.label}: All</NativeSelectOption>
          {filter.options.map((option) => (
            <NativeSelectOption key={option.value} value={option.value}>
              {option.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      ))}
      <p className="ml-auto text-muted-foreground" aria-live="polite">
        {view.total} {view.total === 1 ? "result" : "results"}
      </p>
    </div>
  );
}
