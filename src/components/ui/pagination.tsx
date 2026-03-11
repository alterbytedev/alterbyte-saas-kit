"use client";

import { Button } from "./button";

export interface PaginationProps {
  page: number;
  pageCount: number;
  total: number;
  pageSize: number;
  onPrevious: () => void;
  onNext: () => void;
  showingCount?: number;
}

export function Pagination({
  page,
  pageCount,
  total,
  pageSize,
  onPrevious,
  onNext,
  showingCount,
}: PaginationProps) {
  const start = (page - 1) * pageSize;
  const end = Math.min(start + pageSize, total);
  const displayCount = showingCount ?? end - start;

  return (
    <div className="flex items-center justify-between">
      <p className="text-sm text-muted-foreground">
        Showing {displayCount} of {total}
      </p>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={onPrevious}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= pageCount}
          onClick={onNext}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
