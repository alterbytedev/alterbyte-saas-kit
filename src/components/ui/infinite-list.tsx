"use client";

import type { ReactNode } from "react";
import { useInfiniteList } from "@/hooks/use-infinite-list";
import { Button } from "./button";
import { cn } from "@/lib/utils";

interface InfiniteListProps<T> {
  /** Address of the API, e.g. `/api/samples/photos`. It returns `{ data: { items, next } }`. */
  url: string;
  /** Names the list for screen readers. */
  label: string;
  getKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  /** Shown when the list has no rows at all. */
  empty: ReactNode;
  /** Grid of cards by default; use "divide-y" for rows. */
  className?: string;
}

/**
 * A list that loads the next page as the person scrolls down. A button does the same, for the keyboard,
 * for a screen reader and when scrolling is not wanted, so nothing depends on the scroll alone.
 */
export function InfiniteList<T>(props: InfiniteListProps<T>) {
  // A new address is a new list: the key starts it again from the first page.
  return <InfiniteListBody<T> key={props.url} {...props} />;
}

function InfiniteListBody<T>({ url, label, getKey, renderItem, empty, className }: InfiniteListProps<T>) {
  const { items, loaded, hasMore, loading, error, loadMore, sentinel } = useInfiniteList<T>(url);

  if (loaded && items.length === 0 && !error) return <>{empty}</>;

  return (
    <div>
      <ul aria-label={label} className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-3", className)}>
        {items.map((item) => (
          <li key={getKey(item)}>{renderItem(item)}</li>
        ))}
      </ul>

      <div ref={sentinel} aria-hidden="true" className="h-px" />

      <div className="flex flex-col items-center gap-3 py-6 text-sm text-muted-foreground">
        <p role="status" aria-live="polite">
          {loading
            ? "Loading more…"
            : error
              ? error
              : loaded && !hasMore
                ? `All ${items.length} shown`
                : ""}
        </p>
        {error ? (
          <Button variant="outline" onClick={loadMore}>
            Try again
          </Button>
        ) : (
          hasMore && (
            <Button variant="outline" onClick={loadMore} disabled={loading}>
              Load more
            </Button>
          )
        )}
      </div>
    </div>
  );
}
