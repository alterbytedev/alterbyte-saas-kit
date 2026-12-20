"use client";

import { toast } from "sonner";
import { ContentSection } from "@/components/layout/ContentSection";
import { Form, FormField, Input, SubmitButton } from "@/components/ui";
import { changePassword } from "@/lib/server/auth-actions";
import { changePasswordSchema } from "@/lib/validation/user";

export function SettingsClient() {
  return (
    <ContentSection
      title="Change password"
      description="You need your current password to confirm."
    >
      <Form
        schema={changePasswordSchema}
        action={changePassword}
        onSuccess={() => toast.success("Password updated")}
        className="max-w-sm space-y-4"
      >
        <FormField name="currentPassword" label="Current password">
          <Input type="password" autoComplete="current-password" />
        </FormField>
        <FormField name="newPassword" label="New password" hint="At least 8 characters">
          <Input type="password" autoComplete="new-password" />
        </FormField>
        <FormField name="confirmPassword" label="Confirm new password">
          <Input type="password" autoComplete="new-password" />
        </FormField>
        <SubmitButton>Update password</SubmitButton>
      </Form>
    </ContentSection>
  );
}
