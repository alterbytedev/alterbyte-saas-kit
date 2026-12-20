"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Button,
  FormError,
  FormField,
  InlineCode,
  Input,
  Modal,
  ModalActions,
  SubmitButton,
} from "@/components/ui";
import { PERMISSIONS, PERMISSION_LABELS } from "@/lib/rbac";
import { createRole, updateRole } from "@/lib/server/admin-actions";
import type { RoleSummary } from "@/lib/types";

interface RoleFormDialogProps {
  /** The role to edit. Leave it out to create a new one. */
  role?: RoleSummary;
  onClose: () => void;
}

/** One form for both creating and editing a role. Mount it to open it. */
export function RoleFormDialog({ role, onClose }: RoleFormDialogProps) {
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
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      title={role ? "Edit Role" : "New Role"}
      description={
        role && (
          <>
            <InlineCode>{role.name}</InlineCode>
            {role.isSystem && " (system role — name is fixed)"}
          </>
        )
      }
    >
      <form action={handleSubmit} className="space-y-4">
        {!role && (
          <FormField id="role-name" label="Name (slug)">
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
          <SubmitButton>{role ? "Save" : "Create"}</SubmitButton>
        </ModalActions>
      </form>
    </Modal>
  );
}
