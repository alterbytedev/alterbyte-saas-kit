"use client";

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Avatar,
  AvatarFallback,
  Link,
  LoadingBar,
} from "@/components/ui";
import { Building2, LogOut, UserRound } from "lucide-react";
import { useTenantWords } from "@/components/providers/tenant-words-provider";
import { ButtonLink } from "@/components/ui/button-link";
import type { Permission } from "@/lib/rbac";
import type { ActiveTenant } from "@/lib/types";
import { siteConfig } from "@/config/site";
import { useSignOut } from "@/hooks/use-sign-out";
import { Breadcrumb } from "./Breadcrumb";
import { MobileMenu } from "./MobileMenu";
import { Notifications, type NotificationsProps } from "./Notifications";
import { QuickSearch } from "./QuickSearch";
import { SidebarNav } from "./SidebarNav";

interface NavbarProps {
  user: { id: string; email: string; superAdmin: boolean };
  userPermissions: readonly Permission[];
  /** Missing for a super admin who is in no tenant. */
  tenant: ActiveTenant | null;
  notifications: NotificationsProps["initial"];
}

export function Navbar({ user, userPermissions, tenant, notifications }: NavbarProps) {
  const { signOut, isPending } = useSignOut();
  const { multiTenant, roles } = useTenantWords();

  const initials = user.email
    .split("@")[0]
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <header className="sticky top-0 z-30 flex h-12 shrink-0 items-center justify-between border-b border-border bg-background px-2 md:px-5 print:hidden">
        {isPending && <LoadingBar />}
        <div className="flex min-w-0 items-center gap-1">
          <MobileMenu title={siteConfig.name}>
            <SidebarNav userPermissions={userPermissions} />
          </MobileMenu>
          <Breadcrumb />
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <QuickSearch userPermissions={userPermissions} />
          {multiTenant && tenant && userPermissions.includes("tenant:read") && (
            <ButtonLink
              href="/dashboard/tenant"
              variant="ghost"
              className="max-w-28 min-w-0 gap-1.5 px-2 sm:max-w-48"
              aria-label={`Tenant: ${tenant.name}`}
            >
              <Building2 className="text-muted-foreground" />
              <span className="truncate">{tenant.name}</span>
            </ButtonLink>
          )}
          <Notifications userId={user.id} initial={notifications} />
          <DropdownMenu>
            <DropdownMenuTrigger
              id="user-menu-trigger"
              render={(props) => (
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full"
                  aria-label={`${initials}, user menu`}
                  data-testid="user-menu-trigger"
                  {...props}
                >
                  <Avatar className="size-7">
                    <AvatarFallback className="bg-accent text-xs font-medium text-foreground">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              )}
            />
            <DropdownMenuContent align="end" className="w-56">
              <div className="px-2 py-2">
                <p className="text-sm font-medium wrap-anywhere">{user.email}</p>
                {tenant && (
                  <p className="text-xs wrap-anywhere text-muted-foreground">
                    {roles[tenant.rank]}
                    {multiTenant && ` in ${tenant.name}`}
                  </p>
                )}
                {!tenant && user.superAdmin && <p className="text-xs text-muted-foreground">Super admin</p>}
              </div>
              <DropdownMenuItem render={<Link href="/dashboard/settings" />}>
                <UserRound className="mr-2 size-4" />
                Account settings
              </DropdownMenuItem>
              <DropdownMenuItem onClick={signOut} disabled={isPending}>
                <LogOut className="mr-2 size-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
    </>
  );
}
