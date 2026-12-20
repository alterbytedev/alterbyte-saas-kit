"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button, DataTable, type DataTableColumn } from "@/components/ui";
import type { RoleSummary } from "@/lib/types";
import { RoleFormPanel } from "./RoleFormPanel";

interface AdminRolesPanelProps {
  roles: RoleSummary[];
}

const columns: DataTableColumn<RoleSummary>[] = [
  {
    key: "label",
    header: "Role",
    mobile: "title",
    sortValue: (role) => role.label,
    cell: (role) => role.label,
  },
  {
    key: "name",
    header: "Key",
    mobile: "subtitle",
    cell: (role) => (
      <span className="font-mono text-xs text-muted-foreground">{role.name}</span>
    ),
  },
  {
    key: "type",
    header: "Type",
    mobile: "end-subtitle",
    cell: (role) => (role.isSystem ? "Built in" : "Custom"),
  },
  {
    key: "permissions",
    header: "Permissions",
    className: "text-right tabular-nums",
    mobile: "hidden",
    sortValue: (role) => role.permissions.length,
    cell: (role) => role.permissions.length,
  },
  {
    key: "users",
    header: "Users",
    className: "text-right tabular-nums",
    mobile: "end",
    sortValue: (role) => role.userCount,
    cell: (role) => (
      <>
        {role.userCount}
        <span className="sm:hidden"> {role.userCount === 1 ? "user" : "users"}</span>
      </>
    ),
  },
];

export function AdminRolesPanel({ roles }: AdminRolesPanelProps) {
  /** "new" opens an empty form, an id opens that role for editing. */
  const [editing, setEditing] = useState<string>();
  const role = roles.find((r) => r.id === editing);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Roles"
        description="Each user has one role. Select a role to edit what it allows."
        actions={
          <Button onClick={() => setEditing("new")}>
            <Plus />
            New role
          </Button>
        }
      />
      <DataTable
        columns={columns}
        data={roles}
        getRowId={(r) => r.id}
        emptyMessage="No roles yet."
        onRowSelect={(r) => setEditing(r.id)}
        selectedId={editing}
      />
      {(role || editing === "new") && (
        <RoleFormPanel
          key={editing}
          role={role}
          onClose={() => setEditing(undefined)}
        />
      )}
    </div>
  );
}
