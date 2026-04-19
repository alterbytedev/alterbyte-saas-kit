"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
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
import { AdminAddUser } from "./AdminAddUser";
import { Trash2, KeyRound } from "lucide-react";
import {
  updateUserRole,
  updateUserPassword,
  deleteUser,
} from "@/lib/server/admin-actions";
import { toast } from "sonner";
import type { RoleSummary, UserSummary } from "@/lib/types";

interface AdminUserTableProps {
  users: UserSummary[];
  currentUserId: string;
  availableRoles: RoleSummary[];
  onRoleChange: (userId: string, newRole: string) => void;
  onUserAdded: (user: UserSummary) => void;
}

export function AdminUserTable({ users, currentUserId, availableRoles, onRoleChange, onUserAdded }: AdminUserTableProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Users</CardTitle>
            <CardDescription>
              Add, remove, and manage user roles.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <AdminAddUser availableRoles={availableRoles} onUserAdded={onUserAdded} />
        <div className="rounded-xl border border-border">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="font-medium">Email</TableHead>
                <TableHead className="font-medium">Role</TableHead>
                <TableHead className="font-medium text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={3}
                    className="text-center py-8 text-muted-foreground"
                  >
                    No users yet.
                  </TableCell>
                </TableRow>
              ) : (
                users.map((user) => (
                  <TableRow
                    key={user.id}
                    className="transition-colors hover:bg-muted/50"
                  >
                    <TableCell className="font-medium">{user.email}</TableCell>
                    <TableCell>
                      <UserRoleSelect
                        userId={user.id}
                        currentRole={user.role}
                        disabled={user.id === currentUserId}
                        availableRoles={availableRoles}
                        onRoleChange={onRoleChange}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <ChangePasswordButton
                          userId={user.id}
                          userEmail={user.email}
                        />
                        <DeleteUserButton
                          userId={user.id}
                          userEmail={user.email}
                          disabled={user.id === currentUserId}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

function ChangePasswordButton({
  userId,
  userEmail,
}: {
  userId: string;
  userEmail: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(formData: FormData) {
    setError(null);
    const result = await updateUserPassword(userId, formData);
    if (result?.error) {
      setError(result.error);
      return;
    }
    toast.success("Password updated");
    dialogRef.current?.close();
  }

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => dialogRef.current?.showModal()}
        aria-label={`Change password for ${userEmail}`}
      >
        <KeyRound className="size-4" />
      </Button>
      <dialog
        ref={dialogRef}
        className="fixed top-1/2 left-1/2 max-w-[90vw] rounded-lg border border-border bg-background p-6 shadow-lg backdrop:bg-black/50 -translate-x-1/2 -translate-y-1/2"
        onClose={() => setError(null)}
      >
        <form action={handleSubmit} className="space-y-4 min-w-70">
          <div>
            <h3 className="font-semibold">Change password</h3>
            <p className="text-sm text-muted-foreground mt-0.5">{userEmail}</p>
          </div>
          <div className="flex w-full flex-col space-y-2 items-start">
            <Label
              htmlFor={`new-password-${userId}`}
              className="w-full flex-col items-start justify-start text-left"
            >
              New password
            </Label>
            <Input
              id={`new-password-${userId}`}
              name="newPassword"
              type="password"
              placeholder="••••••••"
              minLength={8}
              required
              className="w-full"
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => dialogRef.current?.close()}
            >
              Cancel
            </Button>
            <Button type="submit">Update</Button>
          </div>
        </form>
      </dialog>
    </>
  );
}

function UserRoleSelect({
  userId,
  currentRole,
  disabled,
  availableRoles,
  onRoleChange,
}: {
  userId: string;
  currentRole: string;
  disabled: boolean;
  availableRoles: RoleSummary[];
  onRoleChange: (userId: string, newRole: string) => void;
}) {
  const [optimisticRole, setOptimisticRole] = useOptimistic(currentRole);
  const [isPending, startTransition] = useTransition();

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newRole = e.target.value;
    startTransition(async () => {
      setOptimisticRole(newRole);
      const formData = new FormData();
      formData.set("role", newRole);
      const result = await updateUserRole(userId, formData);
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      onRoleChange(userId, newRole);
    });
  };

  return (
    <select
      name="role"
      disabled={disabled || isPending}
      value={optimisticRole}
      onChange={handleChange}
      className="h-8 min-w-25 rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm disabled:opacity-50"
    >
      {availableRoles.map((r) => (
        <option key={r.name} value={r.name}>
          {r.label}
        </option>
      ))}
    </select>
  );
}

function DeleteUserButton({
  userId,
  userEmail,
  disabled,
}: {
  userId: string;
  userEmail: string;
  disabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const handleConfirm = async () => {
    const result = await deleteUser(userId);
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
        type="button"
        variant="ghost"
        size="sm"
        disabled={disabled}
        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
        onClick={() => setOpen(true)}
      >
        <Trash2 className="size-4" />
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Remove user"
        description={`Remove ${userEmail}? This cannot be undone.`}
        confirmLabel="Remove"
        variant="destructive"
        onConfirm={handleConfirm}
      />
    </>
  );
}
