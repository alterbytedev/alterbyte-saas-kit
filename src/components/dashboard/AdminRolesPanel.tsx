"use client";

import { useState } from "react";
import {
  Badge,
  Button,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  InlineCode,
} from "@/components/ui";
import { Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { deleteRole } from "@/lib/server/admin-actions";
import { toast } from "sonner";
import type { RoleSummary } from "@/lib/types";
import { RoleFormDialog } from "./RoleFormDialog";

interface AdminRolesPanelProps {
  roles: RoleSummary[];
}

function plural(count: number, noun: string) {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

export function AdminRolesPanel({ roles }: AdminRolesPanelProps) {
  /** "new" opens an empty form, a role opens it for editing. */
  const [editing, setEditing] = useState<RoleSummary | "new" | null>(null);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Roles</CardTitle>
        <CardDescription>
          Create and manage roles and their permissions.
        </CardDescription>
        <CardAction>
          <Button onClick={() => setEditing("new")}>
            <Plus />
            New Role
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <div className="divide-y divide-border rounded-xl border border-border">
          {roles.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No roles yet.
            </p>
          ) : (
            roles.map((role) => (
              <RoleRow
                key={role.id}
                role={role}
                onEdit={() => setEditing(role)}
              />
            ))
          )}
        </div>
      </CardContent>
      {editing && (
        <RoleFormDialog
          role={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </Card>
  );
}

function RoleRow({
  role,
  onEdit,
}: {
  role: RoleSummary;
  onEdit: () => void;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  const deleteBlockedReason = role.isSystem
    ? "System roles cannot be deleted"
    : role.userCount > 0
      ? `${plural(role.userCount, "user")} assigned`
      : undefined;

  const handleDelete = async () => {
    const result = await deleteRole(role.id);
    if (result?.error) {
      toast.error(result.error);
      throw new Error(result.error);
    }
    toast.success("Role deleted");
  };

  return (
    <div className="flex items-center justify-between gap-2 px-4 py-3 transition-colors hover:bg-muted/40">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-sm font-medium">{role.label}</span>
          <InlineCode>{role.name}</InlineCode>
          {role.isSystem && (
            <Badge variant="secondary">
              <Lock /> system
            </Badge>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          {plural(role.permissions.length, "permission")} &middot;{" "}
          {plural(role.userCount, "user")}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          onClick={onEdit}
          aria-label={`Edit ${role.label}`}
        >
          <Pencil />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          disabled={!!deleteBlockedReason}
          title={deleteBlockedReason}
          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={() => setConfirmOpen(true)}
          aria-label={`Delete ${role.label}`}
        >
          <Trash2 />
        </Button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete role"
        description={`Delete role "${role.label}"? This cannot be undone.`}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={handleDelete}
      />
    </div>
  );
}
