import { ContentSection } from "@/components/layout/ContentSection";
import { BarList } from "@/components/ui/bar-list";
import { DescriptionList } from "@/components/ui/description-list";
import { Link } from "@/components/ui/link";
import { StatGroup } from "@/components/ui/stat-group";
import { Status } from "@/components/ui/status";
import type { SiteConfig, UserOverview } from "@/lib/types";
import { TENANT_ROLES } from "@/lib/rbac";
import { getTenantWords } from "@/lib/tenant-words";
import { NewestUsers } from "./NewestUsers";

const linkClass = "shrink-0 font-medium text-primary hover:underline";

interface PlatformOverviewProps {
  users: UserOverview;
  site: SiteConfig;
}

/** Overview for super admins. */
export function PlatformOverview({ users, site }: PlatformOverviewProps) {
  const { roles } = getTenantWords(site.multiTenant);
  const inTenant = TENANT_ROLES.reduce((sum, role) => sum + (users.roles[role] ?? 0), 0);

  return (
    <>
      <StatGroup
        items={[
          {
            label: "Users",
            value: users.total,
            hint: `${users.recent} added in the last 30 days`,
          },
          {
            label: "Pending verification",
            value: users.pending,
            hint: "Email not confirmed yet",
          },
          ...(site.multiTenant
            ? [{ label: "Tenants", value: users.tenants, hint: `${users.total - inTenant} users without one` }]
            : []),
          {
            label: "Public signup",
            value: site.signupEnabled ? "Open" : "Closed",
            hint: site.signupEnabled
              ? "Anyone can make an account"
              : "Only for invited people",
          },
        ]}
      />
      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <ContentSection
          title="Newest users"
          action={
            <Link href="/dashboard/platform/users" className={linkClass}>
              View all users
            </Link>
          }
        >
          <NewestUsers users={users.newest} />
        </ContentSection>
        <div className="space-y-6">
          <ContentSection
            title="Users by role"
            action={
              <Link href="/dashboard/platform/roles" className={linkClass}>
                What roles can do
              </Link>
            }
          >
            <BarList
              max={users.total}
              items={[
                ...TENANT_ROLES.map((role) => ({
                  label: roles[role],
                  value: users.roles[role] ?? 0,
                })),
                { label: "No role yet", value: users.total - inTenant },
              ]}
            />
          </ContentSection>
          <ContentSection
            title="Site settings"
            action={
              <Link href="/dashboard/platform/site" className={linkClass}>
                Edit
              </Link>
            }
          >
            <DescriptionList
              items={[
                {
                  label: "User signups",
                  value: (
                    <Status tone={site.signupEnabled ? "success" : "neutral"}>
                      {site.signupEnabled ? "Open" : "Closed"}
                    </Status>
                  ),
                },
                {
                  label: "Password reset by email",
                  value: (
                    <Status
                      tone={site.forgotPasswordEnabled ? "success" : "neutral"}
                    >
                      {site.forgotPasswordEnabled ? "Enabled" : "Disabled"}
                    </Status>
                  ),
                },
              ]}
            />
          </ContentSection>
        </div>
      </div>
    </>
  );
}
