"use client";

import { useRef, useState, useEffect } from "react";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  ConfirmDialog,
} from "@/components/ui";
import { Plus, Pencil, Trash2, ShieldCheck, Lock } from "lucide-react";
import { createRole, updateRole, deleteRole } from "@/lib/server/admin-actions";
import { toast } from "sonner";
import { PERMISSIONS, PERMISSION_LABELS } from "@/lib/rbac";
import type { RoleSummary } from "@/lib/types";

interface AdminRolesPanelProps {
  roles: RoleSummary[];
}

export function AdminRolesPanel({ roles: initialRoles }: AdminRolesPanelProps) {
  const [roles, setRoles] = useState<RoleSummary[]>(initialRoles);
  const [editingRole, setEditingRole] = useState<RoleSummary | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    setRoles(initialRoles);
  }, [initialRoles]);

  function handleRoleCreated(role: RoleSummary) {
    setRoles((prev) => [...prev, role]);
  }

  function handleRoleSaved(roleId: string, label: string, permissions: string[]) {
    setRoles((prev) =>
      prev.map((r) => (r.id === roleId ? { ...r, label, permissions } : r))
    );
  }

  function handleRoleDeleted(roleId: string) {
    setRoles((prev) => prev.filter((r) => r.id !== roleId));
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Roles</CardTitle>
            <CardDescription>Create and manage roles and their permissions.</CardDescription>
          </div>
          <Button size="sm" onClick={() => { setShowCreate(true); setEditingRole(null); }}>
            <Plus className="mr-2 size-4" />
            New Role
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {showCreate && (
          <CreateRoleForm
            onClose={() => setShowCreate(false)}
            onCreated={handleRoleCreated}
          />
        )}

        <div className="divide-y divide-border rounded-xl border border-border">
          {roles.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No roles yet.</p>
          ) : (
            roles.map((role) => (
              <RoleRow
                key={role.id}
                role={role}
                onEdit={() => { setEditingRole(role); setShowCreate(false); }}
                onDeleted={handleRoleDeleted}
              />
            ))
          )}
        </div>

        {editingRole && (
          <EditRoleDialog
            role={editingRole}
            onClose={() => setEditingRole(null)}
            onSaved={handleRoleSaved}
          />
        )}
      </CardContent>
    </Card>
  );
}

function RoleRow({
  role,
  onEdit,
  onDeleted,
}: {
  role: RoleSummary;
  onEdit: () => void;
  onDeleted: (roleId: string) => void;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  const canDelete = !role.isSystem && role.userCount === 0;

  const handleDelete = async () => {
    const result = await deleteRole(role.id);
    if (result?.error) {
      toast.error(result.error);
      throw new Error(result.error);
    }
    toast.success("Role deleted");
    onDeleted(role.id);
  };

  return (
    <div className="flex items-center justify-between px-4 py-3 hover:bg-muted/40 transition-colors">
      <div className="flex items-center gap-3">
        <ShieldCheck className="size-4 text-muted-foreground shrink-0" />
        <div>
          <div className="flex items-center gap-2">
            <span className="font-medium text-sm">{role.label}</span>
            <code className="rounded bg-muted px-1.5 py-0.5 text-xs font-mono text-muted-foreground">
              {role.name}
            </code>
            {role.isSystem && (
              <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
                <Lock className="size-3" /> system
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            {role.permissions.length} permission{role.permissions.length !== 1 ? "s" : ""} &middot; {role.userCount} user{role.userCount !== 1 ? "s" : ""}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="sm" onClick={onEdit} aria-label={`Edit ${role.label}`}>
          <Pencil className="size-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={!canDelete}
          title={role.isSystem ? "System roles cannot be deleted" : role.userCount > 0 ? `${role.userCount} user(s) assigned` : undefined}
          className="text-destructive hover:bg-destructive/10 hover:text-destructive disabled:opacity-40"
          onClick={() => setConfirmOpen(true)}
          aria-label={`Delete ${role.label}`}
        >
          <Trash2 className="size-4" />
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

function PermissionChecklist({ defaultSelected = [] }: { defaultSelected?: string[] }) {
  return (
    <div className="space-y-2">
      {PERMISSIONS.map((perm) => (
        <label key={perm} className="flex items-center gap-2 cursor-pointer text-sm">
          <input
            type="checkbox"
            name="permissions"
            value={perm}
            defaultChecked={defaultSelected.includes(perm)}
            className="rounded border-input"
          />
          <span>{PERMISSION_LABELS[perm]}</span>
          <code className="ml-auto text-xs text-muted-foreground font-mono">{perm}</code>
        </label>
      ))}
    </div>
  );
}

function CreateRoleForm({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (role: RoleSummary) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(formData: FormData) {
    setError(null);
    setIsPending(true);
    const result = await createRole(undefined, formData);
    setIsPending(false);
    if (result?.error) {
      setError(result.error);
      return;
    }
    if (result?.success && result.data) {
      toast.success("Role created");
      onCreated(result.data as RoleSummary);
      onClose();
    }
  }

  return (
    <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-4">
      <h3 className="font-semibold text-sm">New Role</h3>
      <form action={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="create-name">Name (slug)</Label>
            <Input
              id="create-name"
              name="name"
              placeholder="e.g. billing"
              pattern="^[a-z][a-z0-9_-]*$"
              title="Lowercase letters, numbers, hyphens, underscores"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="create-label">Display label</Label>
            <Input id="create-label" name="label" placeholder="e.g. Billing Manager" required />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label>Permissions</Label>
          <PermissionChecklist />
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={isPending}>Create</Button>
        </div>
      </form>
    </div>
  );
}

function EditRoleDialog({
  role,
  onClose,
  onSaved,
}: {
  role: RoleSummary;
  onClose: () => void;
  onSaved: (roleId: string, label: string, permissions: string[]) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    dialogRef.current?.showModal();
    return () => dialogRef.current?.close();
  }, []);

  async function handleSubmit(formData: FormData) {
    setError(null);
    const result = await updateRole(role.id, formData);
    if (result?.error) {
      setError(result.error);
      return;
    }
    const label = formData.get("label") as string;
    const permissions = formData.getAll("permissions") as string[];
    onSaved(role.id, label, permissions);
    toast.success("Role updated");
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className="fixed top-1/2 left-1/2 w-full max-w-[min(90vw,28rem)] rounded-lg border border-border bg-background p-6 shadow-lg backdrop:bg-black/50 -translate-x-1/2 -translate-y-1/2"
      onClose={onClose}
    >
      <form action={handleSubmit} className="space-y-4">
        <div>
          <h3 className="font-semibold">Edit Role</h3>
          <p className="text-sm text-muted-foreground mt-0.5">
            <code className="font-mono">{role.name}</code>
            {role.isSystem && <span className="ml-2 text-xs">(system role — name is fixed)</span>}
          </p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="edit-label">Display label</Label>
          <Input id="edit-label" name="label" defaultValue={role.label} required />
        </div>
        <div className="space-y-1.5">
          <Label>Permissions</Label>
          <PermissionChecklist defaultSelected={role.permissions} />
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit">Save</Button>
        </div>
      </form>
    </dialog>
  );
}
