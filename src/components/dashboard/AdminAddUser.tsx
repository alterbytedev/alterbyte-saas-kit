"use client";

import { useActionState, useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import {
  Button,
  FormError,
  FormField,
  Input,
  ModalActions,
  SidePanel,
  SubmitButton,
} from "@/components/ui";
import { addUser, type AdminActionResult } from "@/lib/server/admin-actions";
import type { RoleSummary } from "@/lib/types";
import { RoleSelect } from "./RoleSelect";

/** "Add user" button and the panel with its form. */
export function AdminAddUser({
  availableRoles,
}: {
  availableRoles: RoleSummary[];
}) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(
    async (prev: AdminActionResult, formData: FormData) => {
      const result = await addUser(prev, formData);
      if (result?.success) {
        toast.success("User added");
        setOpen(false);
      }
      return result;
    },
    undefined
  );

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus />
        Add user
      </Button>
      <SidePanel
        open={open}
        onOpenChange={setOpen}
        title="Add user"
        description="They can sign in with this email and password once their email is verified."
      >
        <form id="add-user-form" action={action} className="space-y-4">
          <FormField id="add-email" label="Email">
            <Input
              id="add-email"
              name="email"
              type="email"
              placeholder="name@company.com"
              required
            />
          </FormField>
          <FormField
            id="add-password"
            label="Password"
            hint="At least 8 characters"
          >
            <Input
              id="add-password"
              name="password"
              type="password"
              minLength={8}
              autoComplete="new-password"
              required
            />
          </FormField>
          <FormField id="add-role" label="Role">
            <RoleSelect
              id="add-role"
              roles={availableRoles}
              defaultValue="standard"
              className="w-full"
            />
          </FormField>
          <FormError message={state?.error} />
          <ModalActions>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <SubmitButton>Add user</SubmitButton>
          </ModalActions>
        </form>
      </SidePanel>
    </>
  );
}
