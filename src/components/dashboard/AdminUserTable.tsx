"use client";

import { useState } from "react";
import { DataTable, type DataTableColumn } from "@/components/ui";
import type { RoleSummary, UserSummary } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { UserDetails, UserStatus } from "./UserDetails";

interface AdminUserTableProps {
  users: UserSummary[];
  currentUser: { id: string; permissions: readonly string[] };
  availableRoles: RoleSummary[];
}

export function AdminUserTable({
  users,
  currentUser,
  availableRoles,
}: AdminUserTableProps) {
  const [selectedId, setSelectedId] = useState<string>();
  const selected = users.find((user) => user.id === selectedId);
  const roleLabel = (name: string) =>
    availableRoles.find((role) => role.name === name)?.label ?? name;

  const columns: DataTableColumn<UserSummary>[] = [
    {
      key: "name",
      header: "Name",
      mobile: "title",
      sortValue: (user) => user.name,
      cell: (user) => user.name,
    },
    {
      key: "email",
      header: "Email",
      className: "text-muted-foreground",
      mobile: "subtitle",
      sortValue: (user) => user.email,
      cell: (user) => user.email,
    },
    {
      key: "role",
      header: "Role",
      mobile: "end",
      sortValue: (user) => roleLabel(user.role),
      cell: (user) => roleLabel(user.role),
    },
    {
      key: "status",
      header: "Email status",
      mobile: "end-subtitle",
      cell: (user) => <UserStatus verified={user.emailVerified} />,
    },
    {
      key: "created",
      header: "Created",
      mobile: "hidden",
      sortValue: (user) => user.createdAt.getTime(),
      cell: (user) => formatDate(user.createdAt),
    },
  ];

  return (
    <div className="flex items-start gap-5">
      <DataTable
        className="flex-1"
        columns={columns}
        data={users}
        getRowId={(user) => user.id}
        emptyMessage="No users yet."
        searchText={(user) => `${user.name} ${user.email}`}
        searchPlaceholder="Search name or email"
        filters={[
          {
            key: "role",
            label: "Role",
            value: (user) => user.role,
            options: availableRoles.map((role) => ({
              value: role.name,
              label: role.label,
            })),
          },
          {
            key: "status",
            label: "Status",
            value: (user) => (user.emailVerified ? "verified" : "pending"),
            options: [
              { value: "verified", label: "Verified" },
              { value: "pending", label: "Pending" },
            ],
          },
        ]}
        pageSize={20}
        onRowSelect={(user) => setSelectedId(user.id)}
        selectedId={selected?.id}
      />
      {selected && (
        <UserDetails
          key={selected.id}
          user={selected}
          currentUser={currentUser}
          availableRoles={availableRoles}
          onClose={() => setSelectedId(undefined)}
        />
      )}
    </div>
  );
}
