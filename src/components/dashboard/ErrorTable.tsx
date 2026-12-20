"use client";

import { DataTable, Link, Status, type DataTableColumn } from "@/components/ui";
import type { ErrorIssueRow } from "@/lib/server/services/error.service";
import { formatDateTime } from "@/lib/utils";

const columns: DataTableColumn<ErrorIssueRow>[] = [
  {
    key: "message",
    header: "Error",
    mobile: "title",
    className: "max-w-xs",
    sortValue: (issue) => issue.message,
    cell: (issue) => (
      <Link
        href={`/dashboard/admin/errors/${issue.id}`}
        className="block truncate font-medium text-primary hover:underline"
      >
        {issue.message || issue.name}
      </Link>
    ),
  },
  {
    key: "location",
    header: "Place",
    mobile: "subtitle",
    className: "max-w-56",
    sortValue: (issue) => issue.location ?? issue.route ?? "",
    cell: (issue) => (
      <span className="block truncate font-mono text-xs text-muted-foreground">
        {issue.location ?? issue.route ?? "Unknown"}
      </span>
    ),
  },
  {
    key: "count",
    header: "Times",
    mobile: "end",
    className: "text-right tabular-nums",
    sortValue: (issue) => issue.count,
    cell: (issue) => (
      <>
        {issue.count}
        <span className="sm:hidden">×</span>
      </>
    ),
  },
  {
    key: "lastSeen",
    header: "Last seen",
    mobile: "hidden",
    sortValue: (issue) => issue.lastSeenAt.getTime(),
    cell: (issue) => formatDateTime(issue.lastSeenAt),
  },
  {
    key: "status",
    header: "Status",
    mobile: "end-subtitle",
    cell: (issue) => <ErrorStatus resolved={issue.resolved} />,
  },
];

export function ErrorStatus({ resolved }: { resolved: boolean }) {
  return <Status tone={resolved ? "success" : "destructive"}>{resolved ? "Fixed" : "Open"}</Status>;
}

export function ErrorTable({ issues }: { issues: ErrorIssueRow[] }) {
  return (
    <DataTable
      columns={columns}
      data={issues}
      getRowId={(issue) => issue.id}
      emptyMessage="No errors recorded."
      searchText={(issue) =>
        [issue.name, issue.message, issue.location, issue.route, issue.keywords].join(" ")
      }
      searchPlaceholder="Search error code, email or text"
      filters={[
        {
          key: "status",
          label: "Status",
          value: (issue) => (issue.resolved ? "fixed" : "open"),
          options: [
            { value: "open", label: "Open" },
            { value: "fixed", label: "Fixed" },
          ],
        },
        {
          key: "source",
          label: "Where",
          value: (issue) => issue.source,
          options: [
            { value: "server", label: "Server" },
            { value: "browser", label: "Browser" },
          ],
        },
      ]}
      pageSize={20}
    />
  );
}
