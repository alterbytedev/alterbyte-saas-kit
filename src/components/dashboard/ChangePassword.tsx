"use client";

import { toast } from "sonner";
import { SettingsBody, SettingsSection } from "@/components/layout/SettingsSection";
import { Form, FormField, Input, SubmitButton } from "@/components/ui";
import { changePassword } from "@/lib/server/auth-actions";
import { changePasswordSchema } from "@/lib/validation/user";

export function ChangePassword() {
  return (
    <SettingsSection title="Password" description="You need your current one to choose another. Your other devices are signed out.">
      <SettingsBody>
        <Form
          schema={changePasswordSchema}
          action={changePassword}
          onSuccess={() => toast.success("Password updated")}
          className="grid gap-4 sm:grid-cols-2"
        >
          <FormField name="currentPassword" label="Current password" className="sm:col-span-2">
            <Input type="password" autoComplete="current-password" />
          </FormField>
          <FormField name="newPassword" label="New password" hint="At least 8 characters">
            <Input type="password" autoComplete="new-password" />
          </FormField>
          <FormField name="confirmPassword" label="Confirm new password">
            <Input type="password" autoComplete="new-password" />
          </FormField>
          <div className="flex justify-end sm:col-span-2">
            <SubmitButton>Update password</SubmitButton>
          </div>
        </Form>
      </SettingsBody>
    </SettingsSection>
  );
}
