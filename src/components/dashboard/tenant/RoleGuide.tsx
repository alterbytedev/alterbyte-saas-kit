import { RANK_DESCRIPTIONS, RANKS, ROLE_GROUPS, type Rank, type RoleLevels } from "@/lib/rbac";
import { getPageName, type TenantWords } from "@/lib/tenant-words";
import { cn } from "@/lib/utils";

/** What a role adds to the one below it, in the words of the menu. */
function getAdded(rank: Rank, levels: RoleLevels, words: TenantWords): string[] {
  if (rank === "super-admin") {
    return [
      ...(words.multiTenant ? ["Add and delete tenants"] : []),
      `Choose who is ${words.roles.admin}`,
      "Manage all users, site settings and errors",
      "Decide what each role can do",
    ];
  }
  return ROLE_GROUPS.flatMap((group) => {
    const actions = group.actions.filter(({ permission }) => levels[permission] === rank).map(({ label }) => label);
    return levels[group.permission] === rank ? [`Open ${getPageName(group, words)}`, ...actions] : actions;
  });
}

/** The roles from least to most, each with what it adds. Reads the same settings as the guards, so it is always true. */
export function RoleGuide({ words, levels, current }: { words: TenantWords; levels: RoleLevels; current?: Rank }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[...RANKS].reverse().map((rank, index, ranks) => {
        const added = getAdded(rank, levels, words);
        const below = ranks[index - 1];
        return (
          <li
            key={rank}
            className={cn("rounded-lg border border-border p-4", rank === current && "border-primary")}
          >
            <p className="font-medium">
              {words.roles[rank]}
              {rank === current && <span className="ml-2 text-xs font-normal text-primary">Your role</span>}
            </p>
            <p className="text-muted-foreground">{RANK_DESCRIPTIONS[rank]}</p>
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
