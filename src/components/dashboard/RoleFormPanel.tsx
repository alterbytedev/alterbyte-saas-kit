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
import { FULL_ACCESS_ROLE, PERMISSIONS } from "@/lib/rbac";
import { createRole, deleteRole, updateRole } from "@/lib/server/admin-actions";
import type { RoleSummary } from "@/lib/types";
import { PermissionPicker } from "./PermissionPicker";

interface RoleFormPanelProps {
  /** The role to edit. Leave it out to create a new one. */
  role?: RoleSummary;
  onClose: () => void;
}

/** One form for both creating and editing a role. Mount it to open it. */
export function RoleFormPanel({ role, onClose }: RoleFormPanelProps) {
  const [error, setError] = useState<string | null>(null);
  const fullAccess = role?.name === FULL_ACCESS_ROLE;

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
      <form
        action={handleSubmit}
        // React empties a form after its action. After an error the input must stay.
        onReset={(event) => event.preventDefault()}
        className="space-y-4"
      >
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
        {fullAccess && (
          <p className="text-muted-foreground">
            Administrators can always do everything, also in pages added later.
          </p>
        )}
        <PermissionPicker
          defaultValue={fullAccess ? PERMISSIONS : role?.permissions}
          disabled={fullAccess}
        />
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
