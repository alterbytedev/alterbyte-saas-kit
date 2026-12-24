import { useTenantWords } from "@/components/providers/tenant-words-provider";
import { Choice } from "@/components/ui";
import { TENANT_ROLE_DESCRIPTIONS, type TenantRole } from "@/lib/rbac";

/** Pick a role in a form, with what each one is for. Sends `role`. */
export function RoleChoices({ roles, defaultValue }: { roles: readonly TenantRole[]; defaultValue: TenantRole }) {
  const words = useTenantWords();
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-medium">Role</legend>
      {roles.map((role) => (
        <Choice
          key={role}
          type="radio"
          name="role"
          value={role}
          defaultChecked={role === defaultValue}
          label={words.roles[role]}
          description={TENANT_ROLE_DESCRIPTIONS[role]}
        />
      ))}
    </fieldset>
  );
}
