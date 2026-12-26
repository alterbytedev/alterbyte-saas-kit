"use client";

import { useEffect, useRef } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";

/** One page of a list read by cursor. `next` is null on the last page. */
export interface InfinitePage<T> {
  items: T[];
  next: string | null;
}

/**
 * Rows of a list that the API gives one page at a time, by cursor. The next page loads when the
 * `sentinel` at the end of the list comes into view. The query keeps each address apart, and it
 * never runs two requests for the same list at once.
 */
export function useInfiniteList<T>(url: string) {
  const query = useInfiniteQuery({
    queryKey: ["infinite", url],
    queryFn: ({ pageParam }) =>
      apiFetch<InfinitePage<T>>(`${url}${pageParam ? `?cursor=${encodeURIComponent(pageParam)}` : ""}`),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next,
  });

  const sentinel = useRef<HTMLDivElement>(null);
  const { hasNextPage, isFetchingNextPage, isError, fetchNextPage } = query;

  // Keep the latest fetchNextPage for the observer, so the observer is not made again on every render.
  const fetchRef = useRef(fetchNextPage);
  useEffect(() => {
    fetchRef.current = fetchNextPage;
  }, [fetchNextPage]);

  useEffect(() => {
    const element = sentinel.current;
    // After an error only the button tries again: the end is still in view, so this would ask without a pause.
    if (!element || !hasNextPage || isError || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        // Not cancelling a page in flight: the same page is never asked for twice.
        if (entries.some((entry) => entry.isIntersecting)) void fetchRef.current({ cancelRefetch: false });
      },
      { rootMargin: "240px 0px" }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, isError]);

  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  return {
    items,
    loaded: query.data !== undefined || query.isError,
    hasMore: hasNextPage,
    loading: query.isPending || isFetchingNextPage,
    error: query.error?.message ?? null,
    loadMore: () => void fetchNextPage({ cancelRefetch: false }),
    sentinel,
  };
}
