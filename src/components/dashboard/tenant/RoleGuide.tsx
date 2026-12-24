import {
  isTenantAdmin,
  ROLE_GROUPS,
  TENANT_ROLE_DESCRIPTIONS,
  TENANT_ROLE_LABELS,
  TENANT_ROLES,
  type RoleLevels,
  type TenantRole,
} from "@/lib/rbac";
import { cn } from "@/lib/utils";

/** Not on the Roles page, because no setting changes them. */
const ADMIN_ONLY = ["Change someone's role"];

/** What a role adds to the one below it, in the words of the menu. */
function getAdded(role: TenantRole, levels: RoleLevels): string[] {
  const added = ROLE_GROUPS.flatMap(({ permission, label, actions }) => [
    ...(levels[permission] === role ? [`Open ${label}`] : []),
    ...actions.filter((action) => levels[action.permission] === role).map((action) => action.label),
  ]);
  return isTenantAdmin(role) ? [...added, ...ADMIN_ONLY] : added;
}

/** The roles from least to most, each with what it adds. Reads the same settings as the guards, so it is always true. */
export function RoleGuide({ levels, current }: { levels: RoleLevels; current?: TenantRole }) {
  return (
    <ul className="grid gap-3 lg:grid-cols-3">
      {[...TENANT_ROLES].reverse().map((role, index, roles) => {
        const added = getAdded(role, levels);
        const below = roles[index - 1];
        return (
          <li
            key={role}
            className={cn("rounded-lg border border-border p-4", role === current && "border-primary")}
          >
            <p className="font-medium">
              {TENANT_ROLE_LABELS[role]}
              {role === current && <span className="ml-2 text-xs font-normal text-primary">Your role</span>}
            </p>
            <p className="text-muted-foreground">{TENANT_ROLE_DESCRIPTIONS[role]}</p>
            <p className="mt-3 text-xs text-muted-foreground">
              {below ? `Everything ${TENANT_ROLE_LABELS[below].toLowerCase()}s can, and:` : "Can:"}
            </p>
            <ul className="list-disc pl-4">
              {added.map((text) => (
                <li key={text}>{text}</li>
              ))}
              {added.length === 0 && <li>Nothing more</li>}
            </ul>
          </li>
        );
      })}
    </ul>
  );
}
