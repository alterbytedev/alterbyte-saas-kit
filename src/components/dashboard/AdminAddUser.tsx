"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import {
  Button,
  Form,
  FormField,
  Input,
  ModalActions,
  SidePanel,
  SubmitButton,
} from "@/components/ui";
import { addUser } from "@/lib/server/admin-actions";
import type { RoleSummary } from "@/lib/types";
import { addUserSchema } from "@/lib/validation/user";
import { RoleSelect } from "./RoleSelect";

/** "Add user" button and the panel with its form. */
export function AdminAddUser({
  availableRoles,
}: {
  availableRoles: RoleSummary[];
}) {
  const [open, setOpen] = useState(false);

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
        <Form
          // Opens empty every time.
          key={String(open)}
          schema={addUserSchema}
          action={addUser}
          onSuccess={() => {
            toast.success("User added");
            setOpen(false);
          }}
          className="space-y-4"
        >
          <FormField name="email" label="Email">
            <Input type="email" placeholder="name@company.com" />
          </FormField>
          <FormField name="password" label="Password" hint="At least 8 characters">
            <Input type="password" autoComplete="new-password" />
          </FormField>
          <FormField name="role" label="Role">
            <RoleSelect roles={availableRoles} defaultValue="standard" className="w-full" />
          </FormField>
          <ModalActions>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <SubmitButton>Add user</SubmitButton>
          </ModalActions>
        </Form>
      </SidePanel>
    </>
  );
}
