import { ContentSection } from "@/components/layout/ContentSection";
import { DescriptionList } from "@/components/ui/description-list";
import { Link } from "@/components/ui/link";
import { StatGroup } from "@/components/ui/stat-group";
import { Status } from "@/components/ui/status";
import type { RoleSummary, SiteConfig, UserOverview } from "@/lib/types";
import { NewestUsers } from "./NewestUsers";

const linkClass = "shrink-0 font-medium text-primary hover:underline";

interface AdminOverviewProps {
  users: UserOverview;
  roles: RoleSummary[];
  site: SiteConfig;
  canManageSite: boolean;
}

/** Overview for people who manage users. */
export function AdminOverview({
  users,
  roles,
  site,
  canManageSite,
}: AdminOverviewProps) {
  const customRoles = roles.filter((role) => !role.isSystem).length;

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
          {
            label: "Roles",
            value: roles.length,
            hint: customRoles ? `${customRoles} custom` : "All built in",
          },
          {
            label: "Public signup",
            value: site.signupEnabled ? "Open" : "Closed",
            hint: site.signupEnabled
              ? "Anyone can create an account"
              : "Only admins can add users",
          },
        ]}
      />
      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <ContentSection
          title="Newest users"
          action={
            <Link href="/dashboard/admin" className={linkClass}>
              View all users
            </Link>
          }
        >
          <NewestUsers
            users={users.newest}
            roleLabels={Object.fromEntries(roles.map((r) => [r.name, r.label]))}
          />
        </ContentSection>
        <div className="space-y-6">
          <ContentSection
            title="Users by role"
            action={
              canManageSite && (
                <Link href="/dashboard/admin/roles" className={linkClass}>
                  Manage roles
                </Link>
              )
            }
          >
            <ul className="border-t border-border pt-1">
              {roles.map((role) => (
                <li
                  key={role.id}
                  className="grid min-h-8 grid-cols-[8rem_1fr_2rem] items-center gap-3"
                >
                  <span className="truncate">{role.label}</span>
                  <span className="h-2 rounded-xs bg-accent" aria-hidden="true">
                    <span
                      className="block h-full rounded-xs bg-primary"
                      style={{
                        width: `${(role.userCount / Math.max(users.total, 1)) * 100}%`,
                      }}
                    />
                  </span>
                  <span className="text-right tabular-nums">{role.userCount}</span>
                </li>
              ))}
            </ul>
          </ContentSection>
          <ContentSection
            title="Site settings"
            action={
              canManageSite && (
                <Link href="/dashboard/admin/site" className={linkClass}>
                  Edit
                </Link>
              )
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
