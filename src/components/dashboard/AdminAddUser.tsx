"use client";

import { useActionState } from "react";
import { toast } from "sonner";
import { FormError, FormField, Input, SubmitButton } from "@/components/ui";
import { Plus } from "lucide-react";
import { addUser, type AdminActionResult } from "@/lib/server/admin-actions";
import type { RoleSummary } from "@/lib/types";
import { RoleSelect } from "./RoleSelect";

export function AdminAddUser({
  availableRoles,
}: {
  availableRoles: RoleSummary[];
}) {
  const [state, action] = useActionState(
    async (prev: AdminActionResult, formData: FormData) => {
      const result = await addUser(prev, formData);
      if (result?.success) toast.success("User added");
      return result;
    },
    undefined
  );

  return (
    <form
      id="add-user-form"
      action={action}
      className="space-y-4 rounded-lg border border-border p-4"
    >
      <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[2fr_2fr_1fr_auto]">
        <FormField id="add-email" label="Email">
          <Input
            id="add-email"
            name="email"
            type="email"
            placeholder="user@example.com"
            required
          />
        </FormField>
        <FormField id="add-password" label="Password">
          <Input
            id="add-password"
            name="password"
            type="password"
            placeholder="••••••••"
            minLength={8}
            autoComplete="new-password"
            required
          />
        </FormField>
        <FormField id="add-role" label="Role">
          <RoleSelect id="add-role" roles={availableRoles} className="w-full" />
        </FormField>
        <SubmitButton>
          <Plus />
          Add User
        </SubmitButton>
      </div>
      <FormError message={state?.error} />
    </form>
  );
}
