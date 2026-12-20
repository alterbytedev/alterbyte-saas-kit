import {
  CardSkeleton,
  LoadingBar,
  Skeleton,
  TableSkeleton,
} from "@/components/ui";

/**
 * Shown instantly while any page under /dashboard is loading on the server,
 * including pages added later.
 */
export default function DashboardLoading() {
  return (
    <div role="status" className="space-y-6">
      <LoadingBar />
      <span className="sr-only">Loading page…</span>

      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-full max-w-72" />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>

      <TableSkeleton rows={5} columns={3} />
    </div>
  );
}
