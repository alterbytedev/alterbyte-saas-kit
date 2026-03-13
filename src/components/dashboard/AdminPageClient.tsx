"use client";

import { useActionState, useRef, useState } from "react";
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
  Switch,
} from "@/components/ui";
import { Plus, Trash2, KeyRound } from "lucide-react";
import {
  addUser,
  updateSiteConfig,
  updateUserRole,
  updateUserPassword,
  deleteUser,
} from "@/lib/server/admin-actions";
import { ROLES } from "@/lib/validation/user";
import type { SiteConfig, UserSummary } from "@/lib/types";

interface AdminPageClientProps {
  users: UserSummary[];
  siteConfig: SiteConfig;
  currentUserId: string;
}

export function AdminPageClient({
  users: initialUsers,
  siteConfig,
  currentUserId,
}: AdminPageClientProps) {
  const [configState, configAction] = useActionState(updateSiteConfig, undefined);
  const [addState, addAction] = useActionState(addUser, undefined);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Administrator</h1>
        <p className="text-muted-foreground mt-1">
          Manage users and dashboard configuration.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Dashboard Configuration</CardTitle>
          <CardDescription>
            Control global settings for the application.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <form
            id="config-form"
            action={configAction}
            className="flex items-center justify-between gap-4"
          >
            <div className="space-y-0.5">
              <Label htmlFor="signup-enabled">Allow new signups</Label>
              <p className="text-sm text-muted-foreground">
                When disabled, new users cannot create accounts.
              </p>
            </div>
            <input
              type="hidden"
              name="signupEnabled"
              defaultValue={siteConfig.signupEnabled ? "true" : "false"}
              id="signup-toggle-value"
            />
            <Switch
              id="signup-enabled"
              checked={siteConfig.signupEnabled ?? false}
              onCheckedChange={(checked) => {
                const form = document.getElementById("config-form");
                const input = document.getElementById("signup-toggle-value") as HTMLInputElement;
                if (form && input) {
                  input.value = checked ? "true" : "false";
                  (form as HTMLFormElement).requestSubmit();
                }
              }}
            />
          </form>
          {configState?.error && (
            <p className="text-sm text-destructive">{configState.error}</p>
          )}
        </CardContent>
      </Card>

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
          <form
            id="add-user-form"
            action={addAction}
            className="flex flex-wrap items-end gap-4 rounded-lg border border-border p-4"
          >
            <div className="space-y-2 min-w-[200px]">
              <Label htmlFor="add-email">Email</Label>
              <Input
                id="add-email"
                name="email"
                type="email"
                placeholder="user@example.com"
                required
              />
            </div>
            <div className="space-y-2 min-w-[120px]">
              <Label htmlFor="add-password">Password</Label>
              <Input
                id="add-password"
                name="password"
                type="password"
                placeholder="••••••••"
                minLength={8}
                required
              />
            </div>
            <div className="space-y-2 min-w-[140px]">
              <Label htmlFor="add-role">Role</Label>
              <select
                id="add-role"
                name="role"
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm"
              >
                {ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>
            <Button type="submit">
              <Plus className="mr-2 size-4" />
              Add User
            </Button>
          </form>
          {addState?.error && (
            <p className="text-sm text-destructive">{addState.error}</p>
          )}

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
                {initialUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center py-8 text-muted-foreground">
                      No users yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  initialUsers.map((user) => (
                    <TableRow key={user.id} className="transition-colors hover:bg-muted/50">
                      <TableCell className="font-medium">{user.email}</TableCell>
                      <TableCell>
                        <UserRoleSelect
                          userId={user.id}
                          currentRole={user.role}
                          disabled={user.id === currentUserId}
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
    </div>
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
        <form action={handleSubmit} className="space-y-4 min-w-[280px]">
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
}: {
  userId: string;
  currentRole: string;
  disabled: boolean;
}) {
  const action = async (formData: FormData) => {
    await updateUserRole(userId, formData);
  };
  return (
    <form action={action} className="inline-block">
      <select
        name="role"
        disabled={disabled}
        defaultValue={currentRole}
        onChange={(e) => e.target.form?.requestSubmit()}
        className="h-8 min-w-[100px] rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm disabled:opacity-50"
      >
        {ROLES.map((role) => (
          <option key={role} value={role}>
            {role}
          </option>
        ))}
      </select>
    </form>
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
  const action = async (_formData: FormData) => {
    await deleteUser(userId);
  };
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (disabled || !confirm(`Remove user ${userEmail}? This cannot be undone.`)) {
          e.preventDefault();
        }
      }}
      className="inline-block"
    >
      <Button
        type="submit"
        variant="ghost"
        size="sm"
        disabled={disabled}
        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
      >
        <Trash2 className="size-4" />
      </Button>
    </form>
  );
}
