"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Button,
  ConfirmDialog,
  Form,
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
import { createRoleSchema, updateRoleSchema } from "@/lib/validation/role";
import { PermissionPicker } from "./PermissionPicker";

interface RoleFormPanelProps {
  /** The role to edit. Leave it out to create a new one. */
  role?: RoleSummary;
  onClose: () => void;
}

/** One form for both creating and editing a role. Mount it to open it. */
export function RoleFormPanel({ role, onClose }: RoleFormPanelProps) {
  const fullAccess = role?.name === FULL_ACCESS_ROLE;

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
      <Form
        schema={role ? updateRoleSchema : createRoleSchema}
        action={role ? updateRole.bind(null, role.id) : createRole}
        onSuccess={() => {
          toast.success(role ? "Role updated" : "Role created");
          onClose();
        }}
        className="space-y-4"
      >
        {!role && (
          <FormField name="name" label="Key" hint="Lowercase letters, numbers, hyphens and underscores">
            <Input placeholder="e.g. billing" />
          </FormField>
        )}
        <FormField name="label" label="Display label">
          <Input placeholder="e.g. Billing Manager" defaultValue={role?.label} />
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
        <ModalActions>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <SubmitButton>{role ? "Save changes" : "Create role"}</SubmitButton>
        </ModalActions>
      </Form>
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
    if (result?.error) return result;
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
