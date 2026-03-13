"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";

/**
 * Create mutation for a CRUD resource.
 * Invalidates list query and optionally redirects on success.
 */
export function useCrudCreate<TInput, TOutput = unknown>(
  resource: string,
  options?: { redirectTo?: string }
) {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: (values: TInput) =>
      apiFetch<TOutput>(`/api/${resource}`, {
        method: "POST",
        body: JSON.stringify(values),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [resource] });
      toast.success("Created successfully");
      if (options?.redirectTo) {
        router.push(options.redirectTo);
      }
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to create");
    },
  });
}

/**
 * Update mutation for a CRUD resource.
 * Invalidates list and single-item queries, optionally redirects on success.
 */
export function useCrudUpdate<TInput, TOutput = unknown>(
  resource: string,
  id: string,
  options?: { redirectTo?: string }
) {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: (values: TInput) =>
      apiFetch<TOutput>(`/api/${resource}/${id}`, {
        method: "PUT",
        body: JSON.stringify(values),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [resource] });
      queryClient.invalidateQueries({ queryKey: [resource, id] });
      toast.success("Updated successfully");
      if (options?.redirectTo) {
        router.push(options.redirectTo);
      }
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to update");
    },
  });
}

/**
 * Delete mutation for a CRUD resource.
 * Invalidates list query, optionally redirects on success.
 */
export function useCrudDelete(
  resource: string,
  options?: { redirectTo?: string }
) {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/${resource}/${id}`, { method: "DELETE" }),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: [resource] });
      queryClient.invalidateQueries({ queryKey: [resource, id] });
      toast.success("Deleted successfully");
      if (options?.redirectTo) {
        router.push(options.redirectTo);
      }
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to delete");
    },
  });
}
