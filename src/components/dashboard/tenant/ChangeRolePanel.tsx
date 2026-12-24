"use client";

import { toast } from "sonner";
import { useTenantWords } from "@/components/providers/tenant-words-provider";
import { Button, Form, ModalActions, SidePanel, SubmitButton } from "@/components/ui";
import type { ActionResult } from "@/lib/forms";
import type { TenantRole } from "@/lib/rbac";
import { memberRoleSchema } from "@/lib/validation/tenant";
import { RoleChoices } from "./RoleChoices";

interface ChangeRolePanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  person: { name: string; email: string; role: TenantRole };
  /** From `getRolesBelow`: the roles that the person who looks at it may give. */
  roles: readonly TenantRole[];
  action: (formData: FormData) => Promise<ActionResult>;
  onSuccess?: () => void;
}

export function ChangeRolePanel({ open, onOpenChange, person, roles, action, onSuccess }: ChangeRolePanelProps) {
  const words = useTenantWords();

  return (
    <SidePanel open={open} onOpenChange={onOpenChange} title="Change role" description={person.email}>
      <Form
        // Starts from the current role every time.
        key={`${person.email}-${open}`}
        schema={memberRoleSchema}
        action={action}
        onSuccess={({ role }) => {
          toast.success(`${person.name} is now ${words.roles[role]}`);
          onSuccess?.();
          onOpenChange(false);
        }}
        className="space-y-4"
      >
        <RoleChoices roles={roles} defaultValue={person.role} />
        <ModalActions>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <SubmitButton>Save role</SubmitButton>
        </ModalActions>
      </Form>
    </SidePanel>
  );
}
