"use client";

import { DataTable } from "@/components/ui";
import type { UserSummary } from "@/lib/types";
import { formatDate } from "@/lib/utils";

/** Client wrapper: table columns hold functions, which a server page cannot pass. */
export function NewestUsers({
  users,
  roleLabels,
}: {
  users: UserSummary[];
  roleLabels: Record<string, string>;
}) {
  return (
    <DataTable
      data={users}
      getRowId={(user) => user.id}
      emptyMessage="No users yet."
      columns={[
        {
          key: "name",
          header: "Name",
          className: "font-medium",
          mobile: "title",
          cell: (user) => user.name,
        },
        {
          key: "email",
          header: "Email",
          className: "text-muted-foreground",
          mobile: "subtitle",
          cell: (user) => user.email,
        },
        {
          key: "role",
          header: "Role",
          mobile: "end",
          cell: (user) => roleLabels[user.role] ?? user.role,
        },
        {
          key: "created",
          header: "Created",
          mobile: "end-subtitle",
          cell: (user) => formatDate(user.createdAt),
        },
      ]}
    />
  );
}
