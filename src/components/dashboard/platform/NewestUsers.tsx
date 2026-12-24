"use client";

import { useTenantWords } from "@/components/providers/tenant-words-provider";
import { DataTable } from "@/components/ui";
import type { UserSummary } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { getRoleLabel } from "./users";

/** Client wrapper: table columns hold functions, which a server page cannot pass. */
export function NewestUsers({ users }: { users: UserSummary[] }) {
  const words = useTenantWords();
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
          key: "tenant",
          header: words.multiTenant ? "Tenant" : "Role",
          mobile: "end",
          cell: (user) => (words.multiTenant ? user.membership?.tenant.name : getRoleLabel(user, words)) ?? "None yet",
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
