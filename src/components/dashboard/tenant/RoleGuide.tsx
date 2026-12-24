import {
  isTenantAdmin,
  ROLE_GROUPS,
  TENANT_ROLE_DESCRIPTIONS,
  TENANT_ROLES,
  type RoleLevels,
  type TenantRole,
} from "@/lib/rbac";
import { getPageName, type TenantWords } from "@/lib/tenant-words";
import { cn } from "@/lib/utils";

/** Not on the Roles page, because no setting changes them. */
const ADMIN_ONLY = ["Change someone's role"];

/** What a role adds to the one below it, in the words of the menu. */
function getAdded(role: TenantRole, levels: RoleLevels, words: TenantWords): string[] {
  const added = ROLE_GROUPS.flatMap((group) => {
    const actions = group.actions.filter(({ permission }) => levels[permission] === role).map(({ label }) => label);
    return levels[group.permission] === role ? [`Open ${getPageName(group, words)}`, ...actions] : actions;
  });
  return isTenantAdmin(role) ? [...added, ...ADMIN_ONLY] : added;
}

/** The roles from least to most, each with what it adds. Reads the same settings as the guards, so it is always true. */
export function RoleGuide({ words, levels, current }: { words: TenantWords; levels: RoleLevels; current?: TenantRole }) {
  return (
    <ul className="grid gap-3 lg:grid-cols-3">
      {[...TENANT_ROLES].reverse().map((role, index, roles) => {
        const added = getAdded(role, levels, words);
        const below = roles[index - 1];
        return (
          <li
            key={role}
            className={cn("rounded-lg border border-border p-4", role === current && "border-primary")}
          >
            <p className="font-medium">
              {words.roles[role]}
              {role === current && <span className="ml-2 text-xs font-normal text-primary">Your role</span>}
            </p>
            <p className="text-muted-foreground">{TENANT_ROLE_DESCRIPTIONS[role]}</p>
            <p className="mt-3 text-xs text-muted-foreground">
              {below ? `Everything ${words.roles[below].toLowerCase()}s can, and:` : "Can:"}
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
