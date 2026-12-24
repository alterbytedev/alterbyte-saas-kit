"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ContentSection } from "@/components/layout/ContentSection";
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
import { getInviteRoles, type TenantRole } from "@/lib/rbac";
import { RoleChoices } from "./RoleChoices";

export function RenameTenant({ name }: { name: string }) {
  return (
    <ContentSection title="Name">
      <Form
        schema={tenantNameSchema}
        action={renameTenant}
        onSuccess={() => toast.success("Name saved")}
        className="max-w-sm space-y-4"
      >
        <FormField name="name" label="Tenant name">
          <Input defaultValue={name} />
        </FormField>
        <SubmitButton variant="outline">Save name</SubmitButton>
      </Form>
    </ContentSection>
  );
}

/** `actor` is the role of the person who invites: nobody can invite above it. */
export function InviteMember({ actor }: { actor: TenantRole }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Invite</Button>
      <SidePanel
        open={open}
        onOpenChange={setOpen}
        title="Invite someone"
        description="They get an email, and see the invitation after signing in or signing up with this address."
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
            roles={getInviteRoles(actor)}
            defaultValue={actor === "viewer" ? "viewer" : "operator"}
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

export function LeaveTenant({ name }: { name: string }) {
  const [open, setOpen] = useState(false);

  return (
    <ContentSection title="Leave" description="You lose access to everything in this tenant.">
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
    </ContentSection>
  );
}
