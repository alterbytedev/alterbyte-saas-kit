"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";

/**
 * Fetch a single item from a CRUD API by ID.
 */
export function useCrudSingle<T>(resource: string, id: string | null) {
  const query = useQuery({
    queryKey: [resource, id],
    queryFn: () => apiFetch<T>(`/api/${resource}/${id}`),
    enabled: !!id,
  });

  return {
    ...query,
    data: query.data ?? null,
  };
}
