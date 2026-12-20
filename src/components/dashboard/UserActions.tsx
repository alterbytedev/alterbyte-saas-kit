"use client";

import { useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Button,
  ConfirmDialog,
  Form,
  FormField,
  Input,
  Modal,
  ModalActions,
  SubmitButton,
} from "@/components/ui";
import {
  deleteUser,
  updateUserPassword,
  updateUserRole,
} from "@/lib/server/admin-actions";
import type { RoleSummary, UserSummary } from "@/lib/types";
import { adminUpdatePasswordSchema } from "@/lib/validation/user";
import { RoleSelect } from "./RoleSelect";

export function ChangePasswordButton({
  user,
  disabled,
}: {
  user: UserSummary;
  disabled: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="outline" disabled={disabled} onClick={() => setOpen(true)}>
        Change password
      </Button>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title="Change password"
        description={user.email}
      >
        <Form
          key={String(open)}
          schema={adminUpdatePasswordSchema}
          action={updateUserPassword.bind(null, user.id)}
          onSuccess={() => {
            toast.success("Password updated");
            setOpen(false);
          }}
          className="space-y-4 text-left"
        >
          <FormField name="newPassword" label="New password" hint="At least 8 characters">
            <Input type="password" autoComplete="new-password" />
          </FormField>
          <ModalActions>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <SubmitButton>Update</SubmitButton>
          </ModalActions>
        </Form>
      </Modal>
    </>
  );
}

export function UserRoleSelect({
  user,
  disabled,
  availableRoles,
}: {
  user: UserSummary;
  disabled: boolean;
  availableRoles: RoleSummary[];
}) {
  const [optimisticRole, setOptimisticRole] = useOptimistic(user.role);
  const [isPending, startTransition] = useTransition();

  function handleChange(newRole: string) {
    startTransition(async () => {
      setOptimisticRole(newRole);
      const formData = new FormData();
      formData.set("role", newRole);
      const result = await updateUserRole(user.id, formData);
      if (result?.error) toast.error(result.error);
    });
  }

  return (
    <RoleSelect
      roles={availableRoles}
      id="user-role"
      className="w-full"
      disabled={disabled || isPending}
      value={optimisticRole}
      onChange={(event) => handleChange(event.target.value)}
    />
  );
}

export function DeleteUserButton({
  user,
  disabled,
}: {
  user: UserSummary;
  disabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const handleConfirm = async () => {
    const result = await deleteUser(user.id);
    if (result?.error) return result;
    toast.success("User removed");
    router.refresh();
  };

  return (
    <>
      <Button
        variant="destructive"
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        Remove user
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Remove user"
        description={`Remove ${user.email}? This cannot be undone.`}
        confirmLabel="Remove"
        variant="destructive"
        onConfirm={handleConfirm}
      />
    </>
  );
}
