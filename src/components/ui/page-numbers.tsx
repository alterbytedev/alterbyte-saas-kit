"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./button";

/** Pages to show: first, last and those around the current one. `null` is a gap. */
export function getPageList(page: number, pageCount: number): (number | null)[] {
  const pages = Array.from({ length: pageCount }, (_, index) => index + 1);
  if (pageCount <= 7) return pages;
  // Near an end, show five pages there so the row keeps its width.
  const from = Math.min(Math.max(page - 1, 1), pageCount - 4);
  const to = Math.max(Math.min(page + 1, pageCount), 5);
  const shown = pages.filter((n) => n === 1 || n === pageCount || (n >= from && n <= to));
  return shown.flatMap((n, index) =>
    index > 0 && n - shown[index - 1] > 1 ? [null, n] : [n]
  );
}

interface PageNumbersProps {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
}

/** Page buttons for long results people jump around in. `DataTable` has its own simpler pager. */
export function PageNumbers({ page, pageCount, onPageChange }: PageNumbersProps) {
  return (
    <nav aria-label="Pages" className="flex items-center gap-1">
      <Button variant="ghost" size="icon" aria-label="Previous page" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        <ChevronLeft />
      </Button>
      <span className="px-2 tabular-nums sm:hidden">
        {page} of {pageCount}
      </span>
      <ol className="flex items-center gap-1 max-sm:hidden">
        {getPageList(page, pageCount).map((number, index) => (
          <li key={number ?? `gap-${index}`}>
            {number === null ? (
              <span className="inline-flex w-8 justify-center text-muted-foreground" aria-hidden="true">
                …
              </span>
            ) : (
              <Button
                variant={number === page ? "outline" : "ghost"}
                className="min-w-8 px-2 tabular-nums"
                aria-label={`Page ${number}`}
                aria-current={number === page ? "page" : undefined}
                onClick={() => onPageChange(number)}
              >
                {number}
              </Button>
            )}
          </li>
        ))}
      </ol>
      <Button variant="ghost" size="icon" aria-label="Next page" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)}>
        <ChevronRight />
      </Button>
    </nav>
  );
}
