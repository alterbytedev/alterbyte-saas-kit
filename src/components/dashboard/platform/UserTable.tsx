"use client";

import { useState } from "react";
import { Badge, ServerTable, type DataTableColumn } from "@/components/ui";
import { useTenantWords } from "@/components/providers/tenant-words-provider";
import { useServerTable } from "@/hooks";
import type { TenantWords } from "@/lib/tenant-words";
import { formatDate } from "@/lib/utils";
import { TENANT_ROLES } from "@/lib/rbac";
import { UserDetails, UserStatus } from "./UserDetails";
import { getRoleLabel, USERS, type UserRow } from "./users";

const getColumns = (words: TenantWords): DataTableColumn<UserRow>[] => [
  {
    key: "name",
    header: "Name",
    mobile: "title",
    sortable: true,
    cell: (user) => (
      <span className="inline-flex items-center gap-2">
        {user.name}
        {user.superAdmin && <Badge variant="outline">Super admin</Badge>}
      </span>
    ),
  },
  {
    key: "email",
    header: "Email",
    className: "text-muted-foreground",
    mobile: "subtitle",
    sortable: true,
    cell: (user) => user.email,
  },
  ...(words.multiTenant
    ? [
        {
          key: "tenant",
          header: "Tenant",
          mobile: "hidden" as const,
          cell: (user: UserRow) => user.membership?.tenant.name ?? <span className="text-muted-foreground">None yet</span>,
        },
      ]
    : []),
  {
    key: "role",
    header: "Role",
    mobile: "end",
    cell: (user) => getRoleLabel(user, words),
  },
  {
    key: "status",
    header: "Email status",
    mobile: "end-subtitle",
    cell: (user) => <UserStatus verified={user.emailVerified} />,
  },
  {
    key: "createdAt",
    header: "Created",
    mobile: "hidden",
    sortable: true,
    cell: (user) => formatDate(user.createdAt),
  },
];

const getFilters = (words: TenantWords) => [
  {
    key: "role",
    label: "Role",
    options: [
      ...TENANT_ROLES.map((role) => ({ value: role as string, label: words.roles[role] })),
      { value: "none", label: "No role yet" },
      { value: "super-admin", label: "Super admin" },
    ],
  },
  {
    key: "status",
    label: "Status",
    options: [
      { value: "verified", label: "Verified" },
      { value: "pending", label: "Pending" },
    ],
  },
];

export function UserTable({ currentUserId }: { currentUserId: string }) {
  const words = useTenantWords();
  const list = useServerTable<UserRow>(USERS, { sort: { key: "email", descending: false } });
  const [opened, setOpened] = useState<UserRow>();
  // Fresh after a change. Someone who is on another page by now stays open.
  const selected = opened && (list.visibleRows.find((user) => user.id === opened.id) ?? opened);

  return (
    <div className="flex items-start gap-5">
      <ServerTable
        list={list}
        className="flex-1"
        columns={getColumns(words)}
        getRowId={(user) => user.id}
        emptyMessage="No users yet."
        hasSearch
        searchPlaceholder="Search name or email"
        filters={getFilters(words)}
        onRowSelect={(user) => setOpened(user)}
        selectedId={selected?.id}
      />
      {selected && (
        <UserDetails
          key={selected.id}
          user={selected}
          currentUserId={currentUserId}
          onClose={() => setOpened(undefined)}
        />
      )}
    </div>
  );
}
