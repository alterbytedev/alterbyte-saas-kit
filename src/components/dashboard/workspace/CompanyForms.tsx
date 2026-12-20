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
  NativeSelect,
  NativeSelectOption,
  SidePanel,
  SubmitButton,
} from "@/components/ui";
import {
  createCompany,
  deleteCompany,
  inviteMember,
  leaveCompany,
  renameCompany,
} from "@/lib/server/workspace-actions";
import { inviteSchema, workspaceNameSchema } from "@/lib/validation/workspace";
import type { ActiveWorkspace } from "@/lib/workspace-roles";

export function CreateCompany() {
  return (
    <ContentSection
      title="Create a company workspace"
      description="Work with others on the same data. You can be in one company at a time."
    >
      <Form
        schema={workspaceNameSchema}
        action={createCompany}
        onSuccess={({ name }) => toast.success(`${name} created`)}
        className="max-w-sm space-y-4"
      >
        <FormField name="name" label="Company name">
          <Input autoComplete="organization" />
        </FormField>
        <SubmitButton>Create workspace</SubmitButton>
      </Form>
    </ContentSection>
  );
}

export function RenameCompany({ name }: { name: string }) {
  return (
    <ContentSection title="Name">
      <Form
        schema={workspaceNameSchema}
        action={renameCompany}
        onSuccess={() => toast.success("Name saved")}
        className="max-w-sm space-y-4"
      >
        <FormField name="name" label="Company name">
          <Input defaultValue={name} />
        </FormField>
        <SubmitButton variant="outline">Save name</SubmitButton>
      </Form>
    </ContentSection>
  );
}

export function InviteMember() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Invite</Button>
      <SidePanel
        open={open}
        onOpenChange={setOpen}
        title="Invite someone"
        description="They get an email and see the invitation after signing in with this address."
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
          <FormField name="role" label="Role" hint="Admins can invite and remove members.">
            <NativeSelect defaultValue="member" className="w-full">
              <NativeSelectOption value="member">Member</NativeSelectOption>
              <NativeSelectOption value="admin">Admin</NativeSelectOption>
            </NativeSelect>
          </FormField>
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

export function LeaveOrDelete({ workspace, canDelete }: { workspace: ActiveWorkspace; canDelete: boolean }) {
  const [asking, setAsking] = useState<"leave" | "delete">();
  const close = () => setAsking(undefined);

  return (
    <ContentSection title={canDelete ? "Leave or delete" : "Leave"} description="You lose access to everything in this workspace.">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setAsking("leave")}>
          Leave workspace
        </Button>
        {canDelete && (
          <Button variant="destructive" onClick={() => setAsking("delete")}>
            Delete workspace
          </Button>
        )}
      </div>
      <ConfirmDialog
        open={asking === "leave"}
        onOpenChange={close}
        title="Leave workspace"
        description={`Leave ${workspace.name}? You need a new invitation to come back.`}
        confirmLabel="Leave"
        variant="destructive"
        onConfirm={leaveCompany}
      />
      <ConfirmDialog
        open={asking === "delete"}
        onOpenChange={close}
        title="Delete workspace"
        description={`Delete ${workspace.name} and everything in it, for all members? This cannot be undone.`}
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={deleteCompany}
      />
    </ContentSection>
  );
}
