"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiFetchList } from "@/lib/api";

export interface UseCrudListOptions {
  page?: number;
  pageSize?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
  /** Extra query parameters, such as `{ status: "active" }`. Empty values are left out. */
  filters?: Record<string, string>;
}

const DEFAULT_PAGE_SIZE = 10;

/**
 * Fetch a paginated list from a CRUD API.
 * Expects API to support _start, _end, _sort, _order params and return { data, total } in body.
 */
export function useCrudList<T>(
  resource: string,
  options: UseCrudListOptions = {}
) {
  const {
    page = 1,
    pageSize = DEFAULT_PAGE_SIZE,
    sort = "createdAt",
    order = "desc",
    search,
    filters,
  } = options;

  const start = (page - 1) * pageSize;
  const end = start + pageSize;

  const query = useQuery({
    queryKey: [resource, page, pageSize, sort, order, search, filters],
    queryFn: async () => {
      const params = new URLSearchParams({
        _start: String(start),
        _end: String(end),
        _sort: sort,
        _order: order,
      });
      if (search?.trim()) {
        params.set("_search", search.trim());
      }
      for (const [name, value] of Object.entries(filters ?? {})) {
        if (value) params.set(name, value);
      }
      return apiFetchList<T>(`/api/${resource}?${params}`);
    },
    // The page of before stays until the next one is there, instead of a flash of nothing.
    placeholderData: keepPreviousData,
  });

  const data = query.data?.data ?? [];
  const total = query.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return {
    ...query,
    data,
    total,
    pageCount,
    page,
    pageSize,
  };
}
