"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Button,
  ConfirmDialog,
  FormError,
  FormField,
  InlineCode,
  Input,
  ModalActions,
  SidePanel,
  SubmitButton,
} from "@/components/ui";
import { PERMISSIONS, PERMISSION_LABELS } from "@/lib/rbac";
import { createRole, deleteRole, updateRole } from "@/lib/server/admin-actions";
import type { RoleSummary } from "@/lib/types";

interface RoleFormPanelProps {
  /** The role to edit. Leave it out to create a new one. */
  role?: RoleSummary;
  onClose: () => void;
}

/** One form for both creating and editing a role. Mount it to open it. */
export function RoleFormPanel({ role, onClose }: RoleFormPanelProps) {
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(formData: FormData) {
    setError(null);
    const result = role
      ? await updateRole(role.id, formData)
      : await createRole(undefined, formData);
    if (result?.error) {
      setError(result.error);
      return;
    }
    toast.success(role ? "Role updated" : "Role created");
    onClose();
  }

  return (
    <SidePanel
      open
      onOpenChange={(open) => !open && onClose()}
      title={role ? "Edit role" : "New role"}
      description={
        role && (
          <>
            <InlineCode>{role.name}</InlineCode>
            {role.isSystem && " Built-in role. Its key cannot change."}
          </>
        )
      }
    >
      <form action={handleSubmit} className="space-y-4">
        {!role && (
          <FormField id="role-name" label="Key" hint="Lowercase letters, numbers, hyphens and underscores">
            <Input
              id="role-name"
              name="name"
              placeholder="e.g. billing"
              pattern="^[a-z][a-z0-9_\-]*$"
              title="Lowercase letters, numbers, hyphens, underscores"
              required
            />
          </FormField>
        )}
        <FormField id="role-label" label="Display label">
          <Input
            id="role-label"
            name="label"
            placeholder="e.g. Billing Manager"
            defaultValue={role?.label}
            required
          />
        </FormField>
        <fieldset>
          <legend className="mb-1 text-sm font-medium">Permissions</legend>
          {PERMISSIONS.map((permission) => (
            <label
              key={permission}
              className="flex cursor-pointer items-start gap-3 rounded-md py-1.5 text-sm pointer-coarse:py-2.5"
            >
              <input
                type="checkbox"
                name="permissions"
                value={permission}
                defaultChecked={role?.permissions.includes(permission)}
                className="mt-0.5 size-4 shrink-0 accent-primary"
              />
              <span className="flex min-w-0 flex-1 flex-col sm:flex-row sm:justify-between sm:gap-2">
                {PERMISSION_LABELS[permission]}
                <code className="font-mono text-xs wrap-anywhere text-muted-foreground">
                  {permission}
                </code>
              </span>
            </label>
          ))}
        </fieldset>
        <FormError message={error} />
        <ModalActions>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <SubmitButton>{role ? "Save changes" : "Create role"}</SubmitButton>
        </ModalActions>
      </form>
      {role && <DeleteRole role={role} onDeleted={onClose} />}
    </SidePanel>
  );
}

function DeleteRole({
  role,
  onDeleted,
}: {
  role: RoleSummary;
  onDeleted: () => void;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  const blockedReason = role.isSystem
    ? "Built-in roles cannot be deleted."
    : role.userCount > 0
      ? `Assigned to ${role.userCount} ${role.userCount === 1 ? "user" : "users"}. Give them another role first.`
      : undefined;

  async function handleDelete() {
    const result = await deleteRole(role.id);
    if (result?.error) {
      toast.error(result.error);
      throw new Error(result.error);
    }
    toast.success("Role deleted");
    onDeleted();
  }

  return (
    <div className="mt-auto flex items-center justify-between gap-4 border-t border-border pt-4">
      <p className="text-muted-foreground">
        {blockedReason ?? "Deleting a role cannot be undone."}
      </p>
      <Button
        variant="destructive"
        disabled={!!blockedReason}
        onClick={() => setConfirmOpen(true)}
      >
        Delete role
      </Button>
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
