"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DataTable,
  type DataTableColumn,
} from "@/components/ui";
import type { RoleSummary, UserSummary } from "@/lib/types";
import { AdminAddUser } from "./AdminAddUser";
import {
  ChangePasswordButton,
  DeleteUserButton,
  UserRoleSelect,
} from "./UserRowActions";

interface AdminUserTableProps {
  users: UserSummary[];
  currentUserId: string;
  availableRoles: RoleSummary[];
}

export function AdminUserTable({
  users,
  currentUserId,
  availableRoles,
}: AdminUserTableProps) {
  const columns: DataTableColumn<UserSummary>[] = [
    {
      key: "email",
      header: "Email",
      className: "font-medium",
      cell: (user) => user.email,
    },
    {
      key: "role",
      header: "Role",
      cell: (user) => (
        <UserRoleSelect
          user={user}
          disabled={user.id === currentUserId}
          availableRoles={availableRoles}
        />
      ),
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Users</CardTitle>
        <CardDescription>Add, remove, and manage user roles.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <AdminAddUser availableRoles={availableRoles} />
        <DataTable
          columns={columns}
          data={users}
          getRowId={(user) => user.id}
          emptyMessage="No users yet."
          actions={(user) => (
            <div className="flex items-center justify-end gap-1">
              <ChangePasswordButton user={user} />
              <DeleteUserButton
                user={user}
                disabled={user.id === currentUserId}
              />
            </div>
          )}
        />
      </CardContent>
    </Card>
  );
}
