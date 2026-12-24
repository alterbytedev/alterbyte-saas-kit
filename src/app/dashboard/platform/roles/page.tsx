import type { Metadata } from "next";
import { RoleMatrix } from "@/components/dashboard/platform/RoleMatrix";
import { PageHeader } from "@/components/layout/PageHeader";
import { requirePageAccess } from "@/lib/server/auth";
import { readRoleLevels } from "@/lib/server/services/role.service";
import { readTenantWords } from "@/lib/server/site-config";
import { RANK_DESCRIPTIONS, RANKS } from "@/lib/rbac";

export const metadata: Metadata = { title: "Roles" };

export default async function RolesPage() {
  await requirePageAccess("/dashboard/platform/roles");
  const [levels, { roles }] = await Promise.all([readRoleLevels(), readTenantWords()]);

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        title="Roles"
        description="What each role can do. A higher role always has what a lower one has, so ticks follow each other."
      />
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {RANKS.map((rank) => (
          <div key={rank}>
            <dt className="font-medium">{roles[rank]}</dt>
            <dd className="text-pretty text-muted-foreground">{RANK_DESCRIPTIONS[rank]}</dd>
          </div>
        ))}
      </dl>
      {/* Starts again from what was saved. */}
      <RoleMatrix key={JSON.stringify(levels)} levels={levels} />
    </div>
  );
}
