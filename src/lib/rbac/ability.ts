import "server-only";

import { AbilityBuilder, createMongoAbility, type MongoAbility } from "@casl/ability";
import type { Permission } from "./permissions";
import { getCachedRolePermissions } from "./role-cache";

export type AppAbility = MongoAbility<[Permission, "all"]>;

export async function defineAbilityFor(roleName: string): Promise<AppAbility> {
  const { can, build } = new AbilityBuilder<AppAbility>(createMongoAbility);
  const perms = await getCachedRolePermissions(roleName);
  for (const perm of perms) {
    can(perm, "all");
  }
  return build();
}
