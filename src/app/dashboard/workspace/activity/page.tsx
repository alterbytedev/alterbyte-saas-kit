import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { ButtonLink, EmptyState } from "@/components/ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { History } from "lucide-react";
import { requirePageAccess } from "@/lib/server/auth";
import { ACTIVITY_RETENTION_DAYS, listActivity } from "@/lib/server/services/activity.service";
import { getActiveWorkspace } from "@/lib/server/workspace";
import { formatDateTime } from "@/lib/utils";
import { hasWorkspaceRole } from "@/lib/workspace-roles";

export const metadata: Metadata = { title: "Activity" };

/** Owners and admins of a company workspace. A page below `/dashboard/workspace` passes the same address. */
export default async function ActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ before?: string; after?: string }>;
}) {
  const user = await requirePageAccess("/dashboard/workspace");
  const workspace = await getActiveWorkspace(user);
  if (workspace.kind !== "company" || !hasWorkspaceRole(workspace.role, "admin")) {
    redirect("/dashboard/workspace");
  }

  const { before, after } = await searchParams;
  const { items, olderCursor, newerCursor } = await listActivity(workspace.id, { before, after });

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
      {(olderCursor || newerCursor) && (
        <div className="flex justify-end gap-2">
          {newerCursor && (
            <ButtonLink variant="outline" size="sm" href={`?after=${encodeURIComponent(newerCursor)}`}>
              Newer
            </ButtonLink>
          )}
          {olderCursor && (
            <ButtonLink variant="outline" size="sm" href={`?before=${encodeURIComponent(olderCursor)}`}>
              Older
            </ButtonLink>
          )}
        </div>
      )}
    </div>
  );
}
