import type { Metadata } from "next";
import { RoleMatrix } from "@/components/dashboard/platform/RoleMatrix";
import { PageHeader } from "@/components/layout/PageHeader";
import { requirePageAccess } from "@/lib/server/auth";
import { readRoleLevels } from "@/lib/server/services/role.service";
import { readTenantWords } from "@/lib/server/site-config";
import { TENANT_ROLE_DESCRIPTIONS, TENANT_ROLES } from "@/lib/rbac";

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
      <dl className="grid gap-4 sm:grid-cols-3">
        {TENANT_ROLES.map((role) => (
          <div key={role}>
            <dt className="font-medium">{roles[role]}</dt>
            <dd className="text-pretty text-muted-foreground">{TENANT_ROLE_DESCRIPTIONS[role]}</dd>
          </div>
        ))}
      </dl>
      {/* Starts again from what was saved. */}
      <RoleMatrix key={JSON.stringify(levels)} levels={levels} />
    </div>
  );
}
