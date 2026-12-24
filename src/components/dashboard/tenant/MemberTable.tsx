"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Button,
  ConfirmDialog,
  DataTable,
  Form,
  ModalActions,
  SidePanel,
  SubmitButton,
  type DataTableColumn,
} from "@/components/ui";
import { useTenantWords } from "@/components/providers/tenant-words-provider";
import { useServerAction } from "@/hooks";
import { changeMemberRole, removeMember, withdrawInvite } from "@/lib/server/tenant-actions";
import {
  canRemoveMember,
  isTenantAdmin,
  TENANT_ROLES,
  type TenantRole,
} from "@/lib/rbac";
import type { TenantMemberRow } from "@/lib/types";
import { memberRoleSchema } from "@/lib/validation/tenant";
import { RoleChoices } from "./RoleChoices";
import { formatDate } from "@/lib/utils";

interface MemberTableProps {
  members: TenantMemberRow[];
  currentUserId: string;
  /** Role of the person who looks at the table. */
  actor: TenantRole;
  /** Whether that role allows to remove people. */
  canManage: boolean;
}

/** The server checks the same rules; this only hides what it would refuse. */
export function MemberTable({ members, currentUserId, actor, canManage }: MemberTableProps) {
  const words = useTenantWords();
  const [removing, setRemoving] = useState<TenantMemberRow>();
  // The person stays set while the panel closes, so its text does not go blank.
  const [changing, setChanging] = useState<TenantMemberRow>();
  const [changeOpen, setChangeOpen] = useState(false);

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
      sortValue: (member) => TENANT_ROLES.indexOf(member.role),
      cell: (member) => words.roles[member.role],
    },
    {
      key: "actions",
      header: "",
      mobile: "end-subtitle",
      className: "text-right",
      cell: (member) => (
        <>
          {isTenantAdmin(actor) && (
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
          {canManage && member.id !== currentUserId && canRemoveMember(actor, member.role) && (
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Remove ${member.name}`}
              onClick={() => setRemoving(member)}
            >
              Remove
            </Button>
          )}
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
      />
      {changing && (
        <SidePanel
          open={changeOpen}
          onOpenChange={setChangeOpen}
          title="Change role"
          description={changing.id === currentUserId ? `Your own role. When you are not ${words.roles.admin} any more, you cannot change it back.` : changing.email}
        >
          <Form
            key={`${changing.id}-${changeOpen}`}
            schema={memberRoleSchema}
            action={changeMemberRole.bind(null, changing.id)}
            onSuccess={({ role }) => {
              toast.success(`${changing.name} is now ${words.roles[role]}`);
              setChangeOpen(false);
            }}
            className="space-y-4"
          >
            <RoleChoices roles={TENANT_ROLES} defaultValue={changing.role} />
            <ModalActions>
              <Button variant="outline" onClick={() => setChangeOpen(false)}>
                Cancel
              </Button>
              <SubmitButton>Save role</SubmitButton>
            </ModalActions>
          </Form>
        </SidePanel>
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

interface InviteListProps {
  invites: { id: string; email: string; role: string; expiresAt: Date }[];
}

export function InviteList({ invites }: InviteListProps) {
  const { run, pending } = useServerAction();
  const words = useTenantWords();

  return (
    <ul className="divide-y divide-border rounded-lg border border-border">
      {invites.map((invite) => (
        <li key={invite.id} className="flex items-center justify-between gap-3 px-4 py-2">
          <div className="min-w-0">
            <p className="truncate">{invite.email}</p>
            <p className="text-xs text-muted-foreground">
              {words.roles[invite.role as TenantRole]}, until {formatDate(invite.expiresAt)}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={pending}
            aria-label={`Withdraw the invitation of ${invite.email}`}
            onClick={() => run(() => withdrawInvite(invite.id))}
          >
            Withdraw
          </Button>
        </li>
      ))}
    </ul>
  );
}
