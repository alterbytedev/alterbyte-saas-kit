import type { ComponentProps } from "react";
import { NativeSelect, NativeSelectOption } from "@/components/ui";
import type { RoleSummary } from "@/lib/types";

/** Dropdown with the available roles, shared by the add-user form and the user table. */
export function RoleSelect({
  roles,
  ...props
}: ComponentProps<typeof NativeSelect> & { roles: RoleSummary[] }) {
  return (
    <NativeSelect name="role" {...props}>
      {roles.map((role) => (
        <NativeSelectOption key={role.name} value={role.name}>
          {role.label}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}
