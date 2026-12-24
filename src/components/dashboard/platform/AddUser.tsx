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
import { useRefreshList } from "@/hooks";
import { addUser } from "@/lib/server/platform-actions";
import { addUserSchema } from "@/lib/validation/user";
import { USERS } from "./users";

/** "Add user" button and the panel with its form. */
export function AddUser() {
  const [open, setOpen] = useState(false);
  const refresh = useRefreshList(USERS);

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
        description="An account without a tenant, for example for another super admin. They get an email with a link to choose a password. Everyone else is better invited, on the Tenants or the Tenant page."
      >
        <Form
          // Opens empty every time.
          key={String(open)}
          schema={addUserSchema}
          action={addUser}
          onSuccess={() => {
            toast.success("User added");
            void refresh();
            setOpen(false);
          }}
          className="space-y-4"
        >
          <FormField name="email" label="Email">
            <Input type="email" placeholder="name@company.com" />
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
