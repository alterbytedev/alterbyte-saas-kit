import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { ButtonLink, EmptyState } from "@/components/ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { History } from "lucide-react";
import { requirePageAccess } from "@/lib/server/auth";
import {
  ACTIVITY_PAGE_SIZE,
  ACTIVITY_RETENTION_DAYS,
  listActivity,
} from "@/lib/server/services/activity.service";
import { getActiveWorkspace } from "@/lib/server/workspace";
import { formatDateTime } from "@/lib/utils";
import { hasWorkspaceRole } from "@/lib/workspace-roles";

export const metadata: Metadata = { title: "Activity" };

/** Owners and admins of a company workspace. A page below `/dashboard/workspace` passes the same address. */
export default async function ActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const user = await requirePageAccess("/dashboard/workspace");
  const workspace = await getActiveWorkspace(user);
  if (workspace.kind !== "company" || !hasWorkspaceRole(workspace.role, "admin")) {
    redirect("/dashboard/workspace");
  }

  const requested = Number.parseInt((await searchParams).page ?? "1", 10);
  const { items, total, page, pageCount } = await listActivity(workspace.id, Number.isNaN(requested) ? 1 : requested);

  return (
    <div className="max-w-4xl space-y-4">
      <PageHeader
        title="Activity"
        backHref="/dashboard/workspace"
        description={`Who changed what in ${workspace.name}. Entries are kept for ${ACTIVITY_RETENTION_DAYS} days.`}
      />
      {items.length === 0 ? (
        <EmptyState icon={History} title="Nothing yet" description="Changes to members and data show up here." />
      ) : (
        <Table stacked>
          <TableHeader>
            <TableRow>
              <TableHead>When (UTC)</TableHead>
              <TableHead>Who</TableHead>
              <TableHead>What</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((entry) => (
              <TableRow key={entry.id}>
                <TableCell label="When" className="whitespace-nowrap text-muted-foreground">
                  {formatDateTime(entry.createdAt)}
                </TableCell>
                <TableCell label="Who" className="font-medium wrap-anywhere">
                  {entry.actor}
                </TableCell>
                <TableCell label="What" className="wrap-anywhere">
                  {entry.summary}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {pageCount > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {(page - 1) * ACTIVITY_PAGE_SIZE + 1}–{Math.min(page * ACTIVITY_PAGE_SIZE, total)} of {total}
          </p>
          <div className="flex gap-2">
            {page > 1 && (
              <ButtonLink variant="outline" size="sm" href={`?page=${page - 1}`}>
                Previous
              </ButtonLink>
            )}
            {page < pageCount && (
              <ButtonLink variant="outline" size="sm" href={`?page=${page + 1}`}>
                Next
              </ButtonLink>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
