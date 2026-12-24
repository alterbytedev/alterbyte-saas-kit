"use client";

import { Link, ServerTable, Status, type DataTableColumn } from "@/components/ui";
import { useServerTable } from "@/hooks";
import type { ErrorIssueRow, FromApi } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";

type Row = FromApi<ErrorIssueRow>;

const columns: DataTableColumn<Row>[] = [
  {
    key: "message",
    header: "Error",
    mobile: "title",
    className: "max-w-xs",
    sortable: true,
    cell: (issue) => (
      <Link
        href={`/dashboard/platform/errors/${issue.id}`}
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
    sortable: true,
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
    sortable: true,
    cell: (issue) => (
      <>
        {issue.count}
        <span className="sm:hidden">×</span>
      </>
    ),
  },
  {
    key: "lastSeenAt",
    header: "Last seen",
    mobile: "hidden",
    sortable: true,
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

export function ErrorTable() {
  const list = useServerTable<Row>("platform/errors", { sort: { key: "lastSeenAt", descending: true } });
  return (
    <ServerTable
      list={list}
      columns={columns}
      getRowId={(issue) => issue.id}
      emptyMessage="No errors recorded."
      hasSearch
      searchPlaceholder="Search error ID, email or text"
      filters={[
        {
          key: "status",
          label: "Status",
          options: [
            { value: "open", label: "Open" },
            { value: "fixed", label: "Fixed" },
          ],
        },
        {
          key: "source",
          label: "Where",
          options: [
            { value: "server", label: "Server" },
            { value: "browser", label: "Browser" },
          ],
        },
      ]}
    />
  );
}
