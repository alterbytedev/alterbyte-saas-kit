"use client";

import { useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  Button,
  ConfirmDialog,
  FormError,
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
import { RoleSelect } from "./RoleSelect";

export function ChangePasswordButton({ user }: { user: UserSummary }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputId = `new-password-${user.id}`;

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) setError(null);
  }

  async function handleSubmit(formData: FormData) {
    setError(null);
    const result = await updateUserPassword(user.id, formData);
    if (result?.error) {
      setError(result.error);
      return;
    }
    toast.success("Password updated");
    handleOpenChange(false);
  }

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen(true)}
        aria-label={`Change password for ${user.email}`}
      >
        <KeyRound />
      </Button>
      <Modal
        open={open}
        onOpenChange={handleOpenChange}
        title="Change password"
        description={user.email}
      >
        <form action={handleSubmit} className="space-y-4 text-left">
          <FormField id={inputId} label="New password">
            <Input
              id={inputId}
              name="newPassword"
              type="password"
              placeholder="••••••••"
              minLength={8}
              autoComplete="new-password"
              required
            />
          </FormField>
          <FormError message={error} />
          <ModalActions>
            <Button variant="outline" onClick={() => handleOpenChange(false)}>
              Cancel
            </Button>
            <SubmitButton>Update</SubmitButton>
          </ModalActions>
        </form>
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
      aria-label={`Role for ${user.email}`}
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
    if (result?.error) {
      toast.error(result.error);
      throw new Error(result.error);
    }
    toast.success("User removed");
    router.refresh();
  };

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        disabled={disabled}
        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
        onClick={() => setOpen(true)}
        aria-label={`Remove ${user.email}`}
      >
        <Trash2 />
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
