"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button, ConfirmDialog } from "@/components/ui";
import { ChangeRolePanel } from "@/components/dashboard/tenant/ChangeRolePanel";
import { deleteUser, sendPasswordReset, setSuperAdmin } from "@/lib/server/platform-actions";
import { useRefreshList, useServerAction } from "@/hooks";
import { startImpersonating } from "@/lib/server/impersonation-actions";
import { getRolesBelow, type TenantRole } from "@/lib/rbac";
import { changeUserRole } from "@/lib/server/tenant-actions";
import { USERS, type UserRow } from "./users";

/** In the tenant they are in. */
export function ChangeRoleButton({ user }: { user: UserRow }) {
  const [open, setOpen] = useState(false);
  const refresh = useRefreshList(USERS);

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Change role
      </Button>
      <ChangeRolePanel
        open={open}
        onOpenChange={setOpen}
        person={{ name: user.name, email: user.email, role: (user.membership?.role ?? "viewer") as TenantRole }}
        roles={getRolesBelow("super-admin")}
        action={changeUserRole.bind(null, user.id)}
        onSuccess={() => void refresh()}
      />
    </>
  );
}

export function SendResetLinkButton({ user }: { user: UserRow }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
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

export function SuperAdminButton({ user, disabled }: { user: UserRow; disabled: boolean }) {
  const [open, setOpen] = useState(false);
  const refresh = useRefreshList(USERS);

  return (
    <>
      <Button variant="outline" disabled={disabled} onClick={() => setOpen(true)}>
        {user.superAdmin ? "Remove as super admin" : "Make super admin"}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={user.superAdmin ? "Remove as super admin" : "Make super admin"}
        description={
          user.superAdmin
            ? `${user.email} can no longer open the pages under Platform. Their role stays the same.`
            : `${user.email} can then manage every user, what roles can do, and the site settings, just like you.`
        }
        confirmLabel={user.superAdmin ? "Remove" : "Make super admin"}
        onConfirm={async () => {
          const result = await setSuperAdmin(user.id, !user.superAdmin);
          if (result?.error) return result;
          toast.success(user.superAdmin ? "No longer a super admin" : "Now a super admin");
          await refresh();
        }}
      />
    </>
  );
}

export function DeleteUserButton({
  user,
  disabled,
  onDeleted,
}: {
  user: UserRow;
  disabled: boolean;
  onDeleted: () => void;
}) {
  const [open, setOpen] = useState(false);
  const refresh = useRefreshList(USERS);

  const handleConfirm = async () => {
    const result = await deleteUser(user.id);
    if (result?.error) return result;
    toast.success("User removed");
    await refresh();
    onDeleted();
  };

  return (
    <>
      <Button variant="destructive" disabled={disabled} onClick={() => setOpen(true)}>
        Remove user
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Remove user"
        description={`Remove ${user.email}? What they made stays. This cannot be undone.`}
        confirmLabel="Remove"
        variant="destructive"
        onConfirm={handleConfirm}
      />
    </>
  );
}

/** Looks at the site as this person. Shown only for people who are not super admins; see impersonation.ts */
export function LookAsButton({ user }: { user: UserRow }) {
  const { run, pending } = useServerAction();
  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() => run(() => startImpersonating(user.id))}
    >
      Look as {user.name}
    </Button>
  );
}
