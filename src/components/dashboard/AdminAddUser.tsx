"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { Button, Input, Label } from "@/components/ui";
import { Plus } from "lucide-react";
import { addUser } from "@/lib/server/admin-actions";
import type { RoleSummary, UserSummary } from "@/lib/types";

export function AdminAddUser({
  availableRoles,
  onUserAdded,
}: {
  availableRoles: RoleSummary[];
  onUserAdded: (user: UserSummary) => void;
}) {
  const [state, action] = useActionState(addUser, undefined);

  useEffect(() => {
    if (state && "success" in state && state.success && state.data) {
      toast.success("User added");
      onUserAdded(state.data as UserSummary);
    }
  }, [state, onUserAdded]);

  return (
    <>
      <form
        id="add-user-form"
        action={action}
        className="flex flex-wrap items-end gap-4 rounded-lg border border-border p-4"
      >
        <div className="space-y-2 min-w-50">
          <Label htmlFor="add-email">Email</Label>
          <Input
            id="add-email"
            name="email"
            type="email"
            placeholder="user@example.com"
            required
          />
        </div>
        <div className="space-y-2 min-w-30">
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
        <div className="space-y-2 min-w-35">
          <Label htmlFor="add-role">Role</Label>
          <select
            id="add-role"
            name="role"
            className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm"
          >
            {availableRoles.map((role) => (
              <option key={role.name} value={role.name}>
                {role.label}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit">
          <Plus className="mr-2 size-4" />
          Add User
        </Button>
      </form>
      {state?.error && (
        <p className="text-sm text-destructive">{state.error}</p>
      )}
    </>
  );
}
