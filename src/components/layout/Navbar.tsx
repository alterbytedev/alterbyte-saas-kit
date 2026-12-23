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
import { LogOut, UserRound, X } from "lucide-react";
import { useState } from "react";
import { SIGNED_IN_COOKIE } from "@/lib/workspace-roles";
import { siteConfig } from "@/config/site";
import { useSignOut } from "@/hooks/use-sign-out";
import type { Permission } from "@/lib/rbac";
import { Breadcrumb } from "./Breadcrumb";
import { MobileMenu } from "./MobileMenu";
import { Notifications, type NotificationsProps } from "./Notifications";
import { QuickSearch } from "./QuickSearch";
import { SidebarNav } from "./SidebarNav";
import { WorkspaceSwitcher, type WorkspaceSwitcherProps } from "./WorkspaceSwitcher";

interface NavbarProps {
  user: { id: string; email: string; role: string };
  userPermissions: readonly Permission[];
  workspaces: WorkspaceSwitcherProps["workspaces"];
  activeWorkspace: WorkspaceSwitcherProps["active"];
  justSignedIn: boolean;
  notifications: NotificationsProps["initial"];
}

export function Navbar({ user, userPermissions, workspaces, activeWorkspace, justSignedIn, notifications }: NavbarProps) {
  const { signOut, isPending } = useSignOut();
  // Once after each sign-in: say which workspace this is.
  const [notice, setNotice] = useState(justSignedIn);

  function dismiss() {
    setNotice(false);
    document.cookie = `${SIGNED_IN_COOKIE}=; path=/; max-age=0`;
  }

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
          <WorkspaceSwitcher
            workspaces={workspaces}
            active={activeWorkspace}
            highlighted={notice}
            onSeen={dismiss}
            canOpenSettings={userPermissions.includes("workspace:read")}
          />
          <Notifications userId={user.id} initial={notifications} />
          <DropdownMenu>
            <DropdownMenuTrigger
              id="user-menu-trigger"
              render={(props) => (
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full"
                  aria-label="User menu"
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
                <p className="text-xs text-muted-foreground capitalize">{user.role}</p>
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
      {notice && (
        <div role="status" className="flex items-center justify-end gap-2 border-b border-border bg-accent px-3 py-1.5 text-sm md:px-5 print:hidden">
          <p className="min-w-0 wrap-anywhere">
            You are in the <strong>{activeWorkspace.name}</strong> workspace.
            {workspaces.length > 1 && " Switch it at the top right."}
          </p>
          <Button variant="ghost" size="icon" className="size-6 shrink-0" aria-label="Dismiss" onClick={dismiss}>
            <X />
          </Button>
        </div>
      )}
    </>
  );
}
