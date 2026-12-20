"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  Button,
  ConfirmDialog,
  DataTable,
  NativeSelect,
  NativeSelectOption,
  type DataTableColumn,
} from "@/components/ui";
import { changeMemberRole, removeMember, withdrawInvite } from "@/lib/server/workspace-actions";
import {
  canRemoveMember,
  WORKSPACE_ROLE_LABELS,
  WORKSPACE_ROLES,
  type WorkspaceMemberRow,
  type WorkspaceRole,
} from "@/lib/workspace-roles";
import { formatDate } from "@/lib/utils";

interface MemberTableProps {
  members: WorkspaceMemberRow[];
  currentUserId: string;
  /** Role of the person who looks at the table, or nothing when they may not change anyone. */
  actor?: WorkspaceRole;
}

/** The server checks the same rules; this only hides what it would refuse. */
export function MemberTable({ members, currentUserId, actor }: MemberTableProps) {
  const [pending, startTransition] = useTransition();
  const [removing, setRemoving] = useState<WorkspaceMemberRow>();

  function changeRole(userId: string, role: string) {
    const formData = new FormData();
    formData.set("role", role);
    startTransition(async () => {
      const result = await changeMemberRole(userId, formData);
      if (result?.error) toast.error(result.error);
      else toast.success("Role changed");
    });
  }

  const columns: DataTableColumn<WorkspaceMemberRow>[] = [
    {
      key: "name",
      header: "Name",
      mobile: "title",
      sortValue: (member) => member.name,
      cell: (member) => (member.id === currentUserId ? `${member.name} (you)` : member.name),
    },
    {
      key: "email",
      header: "Email",
      mobile: "subtitle",
      className: "text-muted-foreground",
      sortValue: (member) => member.email,
      cell: (member) => member.email,
    },
    {
      key: "role",
      header: "Role",
      mobile: "end",
      cell: (member) =>
        actor === "owner" ? (
          <NativeSelect
            size="sm"
            aria-label={`Role of ${member.name}`}
            value={member.role}
            disabled={pending}
            onChange={(event) => changeRole(member.id, event.target.value)}
          >
            {WORKSPACE_ROLES.map((role) => (
              <NativeSelectOption key={role} value={role}>
                {WORKSPACE_ROLE_LABELS[role]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        ) : (
          WORKSPACE_ROLE_LABELS[member.role]
        ),
    },
    {
      key: "actions",
      header: "",
      mobile: "end-subtitle",
      className: "text-right",
      cell: (member) =>
        actor &&
        member.id !== currentUserId &&
        canRemoveMember(actor, member.role) && (
          <Button variant="ghost" size="sm" onClick={() => setRemoving(member)}>
            Remove
          </Button>
        ),
    },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        data={members}
        getRowId={(member) => member.id}
        emptyMessage="No members."
      />
      <ConfirmDialog
        open={removing !== undefined}
        onOpenChange={() => setRemoving(undefined)}
        title="Remove member"
        description={`Remove ${removing?.email ?? ""}? They lose access at once. What they made stays.`}
        confirmLabel="Remove"
        variant="destructive"
        onConfirm={() => removeMember(removing?.id ?? "")}
      />
    </>
  );
}

interface InviteListProps {
  invites: { id: string; email: string; role: string; expiresAt: Date }[];
}

export function InviteList({ invites }: InviteListProps) {
  const [pending, startTransition] = useTransition();

  return (
    <ul className="divide-y divide-border rounded-lg border border-border">
      {invites.map((invite) => (
        <li key={invite.id} className="flex items-center justify-between gap-3 px-4 py-2">
          <div className="min-w-0">
            <p className="truncate">{invite.email}</p>
            <p className="text-xs text-muted-foreground">
              {WORKSPACE_ROLE_LABELS[invite.role as WorkspaceRole]}, until {formatDate(invite.expiresAt)}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={pending}
            aria-label={`Withdraw the invitation of ${invite.email}`}
            onClick={() =>
              startTransition(async () => {
                const result = await withdrawInvite(invite.id);
                if (result?.error) toast.error(result.error);
              })
            }
          >
            Withdraw
          </Button>
        </li>
      ))}
    </ul>
  );
}
