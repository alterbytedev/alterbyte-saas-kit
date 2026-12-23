"use client";

import { useOptimistic, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button, ConfirmDialog } from "@/components/ui";
import {
  deleteUser,
  sendPasswordReset,
  updateUserRole,
} from "@/lib/server/admin-actions";
import { useServerAction } from "@/hooks";
import type { RoleSummary, UserSummary } from "@/lib/types";
import { RoleSelect } from "./RoleSelect";

export function SendResetLinkButton({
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
        Send reset link
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Send password reset link"
        description={`Email ${user.email} a link to choose a new password? The current one works until they do.`}
        confirmLabel="Send link"
        onConfirm={async () => {
          const result = await sendPasswordReset(user.id);
          if (!result?.error) toast.success(`Reset link sent to ${user.email}`);
          return result;
        }}
      />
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
  const { run, pending } = useServerAction();

  function handleChange(newRole: string) {
    run(() => {
      setOptimisticRole(newRole);
      const formData = new FormData();
      formData.set("role", newRole);
      return updateUserRole(user.id, formData);
    });
  }

  return (
    <RoleSelect
      roles={availableRoles}
      id="user-role"
      className="w-full"
      disabled={disabled || pending}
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
