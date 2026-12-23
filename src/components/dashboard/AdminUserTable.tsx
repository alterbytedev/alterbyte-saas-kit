"use client";

import { useState } from "react";
import { ServerTable, type DataTableColumn } from "@/components/ui";
import { useServerTable } from "@/hooks";
import type { RoleSummary } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { UserDetails, UserStatus } from "./UserDetails";
import { USERS, type UserRow } from "./users";

interface AdminUserTableProps {
  currentUser: { id: string; permissions: readonly string[] };
  availableRoles: RoleSummary[];
}

export function AdminUserTable({
  currentUser,
  availableRoles,
}: AdminUserTableProps) {
  const list = useServerTable<UserRow>(USERS, { sort: { key: "email", descending: false } });
  const [opened, setOpened] = useState<UserRow>();
  // Fresh after a change. Someone who is on another page by now stays open.
  const selected = opened && (list.visibleRows.find((user) => user.id === opened.id) ?? opened);
  const roleLabel = (name: string) =>
    availableRoles.find((role) => role.name === name)?.label ?? name;

  const columns: DataTableColumn<UserRow>[] = [
    {
      key: "name",
      header: "Name",
      mobile: "title",
      sortable: true,
      cell: (user) => user.name,
    },
    {
      key: "email",
      header: "Email",
      className: "text-muted-foreground",
      mobile: "subtitle",
      sortable: true,
      cell: (user) => user.email,
    },
    {
      key: "role",
      header: "Role",
      mobile: "end",
      sortable: true,
      cell: (user) => roleLabel(user.role),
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

  return (
    <div className="flex items-start gap-5">
      <ServerTable
        list={list}
        className="flex-1"
        columns={columns}
        getRowId={(user) => user.id}
        emptyMessage="No users yet."
        hasSearch
        searchPlaceholder="Search name or email"
        filters={[
          {
            key: "role",
            label: "Role",
            options: availableRoles.map((role) => ({
              value: role.name,
              label: role.label,
            })),
          },
          {
            key: "status",
            label: "Status",
            options: [
              { value: "verified", label: "Verified" },
              { value: "pending", label: "Pending" },
            ],
          },
        ]}
        onRowSelect={(user) => setOpened(user)}
        selectedId={selected?.id}
      />
      {selected && (
        <UserDetails
          key={selected.id}
          user={selected}
          currentUser={currentUser}
          availableRoles={availableRoles}
          onRoleChanged={(role) => setOpened({ ...selected, role })}
          onClose={() => setOpened(undefined)}
        />
      )}
    </div>
  );
}
