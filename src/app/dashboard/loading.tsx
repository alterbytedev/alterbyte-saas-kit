import {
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
    <div role="status" className="space-y-4">
      <LoadingBar />
      <span className="sr-only">Loading page…</span>

      <div className="space-y-2">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-full max-w-72" />
      </div>

      <Skeleton className="h-8 w-full max-w-64" />
      <TableSkeleton rows={8} columns={4} />
    </div>
  );
}
