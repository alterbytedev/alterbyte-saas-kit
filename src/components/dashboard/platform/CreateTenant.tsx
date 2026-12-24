"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button, Form, FormField, Input, ModalActions, SidePanel, SubmitButton } from "@/components/ui";
import { useRefreshList } from "@/hooks";
import { createTenant } from "@/lib/server/tenant-actions";
import { tenantSchema } from "@/lib/validation/tenant";
import { TENANTS } from "./TenantTable";

/** "New tenant" button and the panel with its form. */
export function CreateTenant() {
  const [open, setOpen] = useState(false);
  const refresh = useRefreshList(TENANTS);

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus />
        New tenant
      </Button>
      <SidePanel
        open={open}
        onOpenChange={setOpen}
        title="New tenant"
        description="The first admin gets an invitation, and then invites the others."
      >
        <Form
          // Opens empty every time.
          key={String(open)}
          schema={tenantSchema}
          action={createTenant}
          onSuccess={({ name, email }) => {
            toast.success(`${name} created, ${email} is invited`);
            void refresh();
            setOpen(false);
          }}
          className="space-y-4"
        >
          <FormField name="name" label="Tenant name" hint="The company or team">
            <Input />
          </FormField>
          <FormField name="email" label="Email of the tenant admin">
            <Input type="email" placeholder="name@company.com" />
          </FormField>
          <ModalActions>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <SubmitButton>Create tenant</SubmitButton>
          </ModalActions>
        </Form>
      </SidePanel>
    </>
  );
}
