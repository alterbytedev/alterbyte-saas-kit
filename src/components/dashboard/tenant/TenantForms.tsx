"use client";

import { useState } from "react";
import { toast } from "sonner";
import { SettingsBody, SettingsRow, SettingsSection } from "@/components/layout/SettingsSection";
import {
  Button,
  ConfirmDialog,
  Form,
  FormField,
  Input,
  ModalActions,
  SidePanel,
  SubmitButton,
} from "@/components/ui";
import {
  inviteMember,
  leaveTenant,
  renameTenant,
} from "@/lib/server/tenant-actions";
import { inviteSchema, tenantNameSchema } from "@/lib/validation/tenant";
import type { TenantRole } from "@/lib/rbac";
import { RoleChoices } from "./RoleChoices";

export function TenantSettings({ name, canRename }: { name: string; canRename: boolean }) {
  return (
    <SettingsSection title="Settings" description={canRename ? "The name, and your own place here." : "Your own place here."}>
      {canRename && (
        <SettingsBody>
          <Form
            schema={tenantNameSchema}
            action={renameTenant}
            onSuccess={() => toast.success("Name saved")}
            className="flex flex-wrap items-end gap-3"
          >
            <FormField name="name" label="Name" className="min-w-0 flex-1 basis-56">
              <Input defaultValue={name} />
            </FormField>
            <SubmitButton variant="outline">Save name</SubmitButton>
          </Form>
        </SettingsBody>
      )}
      <LeaveTenant name={name} />
    </SettingsSection>
  );
}

/** `below` are the roles that the person may give, from `getRolesBelow`. */
export function AddMember({ below }: { below: readonly TenantRole[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Add member</Button>
      <SidePanel
        open={open}
        onOpenChange={setOpen}
        title="Add member"
        description="They get an invitation by email, and join after signing in or signing up with this address."
      >
        <Form
          key={String(open)}
          schema={inviteSchema}
          action={inviteMember}
          onSuccess={({ email }) => {
            toast.success(`Invitation sent to ${email}`);
            setOpen(false);
          }}
          className="space-y-4"
        >
          <FormField name="email" label="Email">
            <Input type="email" placeholder="name@company.com" />
          </FormField>
          <RoleChoices
            roles={below}
            defaultValue={below.includes("operator") ? "operator" : "viewer"}
          />
          <ModalActions>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <SubmitButton>Send invitation</SubmitButton>
          </ModalActions>
        </Form>
      </SidePanel>
    </>
  );
}

function LeaveTenant({ name }: { name: string }) {
  const [open, setOpen] = useState(false);

  return (
    <SettingsRow title="Leave" description="You lose access to everything in this tenant.">
      <Button variant="outline" onClick={() => setOpen(true)}>
        Leave tenant
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Leave tenant"
        description={`Leave ${name}? You need a new invitation to come back.`}
        confirmLabel="Leave"
        variant="destructive"
        onConfirm={leaveTenant}
      />
    </SettingsRow>
  );
}
