"use client";

import { useState } from "react";
import {
  Button,
  ConfirmDialog,
  DataTable,
  type DataTableColumn,
} from "@/components/ui";
import { useTenantWords } from "@/components/providers/tenant-words-provider";
import { useServerAction } from "@/hooks";
import { changeMemberRole, removeMember, withdrawInvite } from "@/lib/server/tenant-actions";
import { RANKS, type Rank, type TenantRole } from "@/lib/rbac";
import type { TenantMemberRow } from "@/lib/types";
import { ChangeRolePanel } from "./ChangeRolePanel";
import { formatDate } from "@/lib/utils";

const PAGE_SIZE = 20;

interface MemberTableProps {
  members: TenantMemberRow[];
  currentUserId: string;
  /** From `getRolesBelow`: whom the person who looks at the table may change. Empty for nobody. */
  below: readonly TenantRole[];
}

/** The server checks the same rules; this only hides what it would refuse. */
export function MemberTable({ members, currentUserId, below }: MemberTableProps) {
  const words = useTenantWords();
  const [removing, setRemoving] = useState<TenantMemberRow>();
  // The person stays set while the panel closes, so its text does not go blank.
  const [changing, setChanging] = useState<TenantMemberRow>();
  const [changeOpen, setChangeOpen] = useState(false);

  const isBelow = (rank: Rank) => (below as readonly Rank[]).includes(rank);

  const columns: DataTableColumn<TenantMemberRow>[] = [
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
      sortValue: (member) => RANKS.indexOf(member.rank),
      cell: (member) => words.roles[member.rank],
    },
    {
      key: "actions",
      header: "",
      mobile: "end-subtitle",
      className: "text-right",
      cell: (member) =>
        isBelow(member.rank) && (
          <>
            {below.length > 1 && (
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Change the role of ${member.name}`}
                onClick={() => {
                  setChanging(member);
                  setChangeOpen(true);
                }}
              >
                Change role
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Remove ${member.name}`}
              onClick={() => setRemoving(member)}
            >
              Remove
            </Button>
          </>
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
        pageSize={PAGE_SIZE}
        // A few people are found faster by looking.
        searchText={members.length > PAGE_SIZE ? (member) => `${member.name} ${member.email}` : undefined}
        searchPlaceholder="Search members"
      />
      {changing && (
        <ChangeRolePanel
          open={changeOpen}
          onOpenChange={setChangeOpen}
          person={changing}
          roles={below}
          action={changeMemberRole.bind(null, changing.id)}
        />
      )}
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

interface InviteRow {
  id: string;
  email: string;
  role: string;
  expiresAt: Date;
}

interface InviteListProps {
  invites: InviteRow[];
  /** Same as in `MemberTable`. */
  below: readonly TenantRole[];
}

export function InviteList({ invites, below }: InviteListProps) {
  const { run, pending } = useServerAction();
  const words = useTenantWords();

  const columns: DataTableColumn<InviteRow>[] = [
    { key: "email", header: "Email", mobile: "title", sortValue: (invite) => invite.email, cell: (invite) => invite.email },
    { key: "role", header: "Role", mobile: "end", cell: (invite) => words.roles[invite.role as TenantRole] },
    {
      key: "until",
      header: "Open until",
      mobile: "subtitle",
      className: "text-muted-foreground",
      sortValue: (invite) => invite.expiresAt.getTime(),
      cell: (invite) => formatDate(invite.expiresAt),
    },
    {
      key: "actions",
      header: "",
      mobile: "end-subtitle",
      className: "text-right",
      cell: (invite) =>
        below.includes(invite.role as TenantRole) && (
          <Button
            variant="ghost"
            size="sm"
            disabled={pending}
            aria-label={`Withdraw the invitation of ${invite.email}`}
            onClick={() => run(() => withdrawInvite(invite.id))}
          >
            Withdraw
          </Button>
        ),
    },
  ];

  return <DataTable columns={columns} data={invites} getRowId={(invite) => invite.id} pageSize={PAGE_SIZE} />;
}
