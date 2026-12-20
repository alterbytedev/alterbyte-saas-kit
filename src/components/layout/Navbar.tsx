"use client";

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Avatar,
  AvatarFallback,
  LoadingBar,
} from "@/components/ui";
import { LogOut, User } from "lucide-react";
import { siteConfig } from "@/config/site";
import { useSignOut } from "@/hooks/use-sign-out";
import type { Permission } from "@/lib/rbac";
import { MobileMenu } from "./MobileMenu";
import { SidebarNav } from "./SidebarNav";

interface NavbarProps {
  user: { email: string; role: string };
  userPermissions: readonly Permission[];
}

export function Navbar({ user, userPermissions }: NavbarProps) {
  const { signOut, isPending } = useSignOut();

  const initials = user.email
    .split("@")[0]
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-border bg-background px-4 md:px-6">
      {isPending && <LoadingBar />}
      <div className="flex items-center gap-2">
        <MobileMenu title={siteConfig.name}>
          <SidebarNav userPermissions={userPermissions} />
        </MobileMenu>
        <p className="text-sm font-medium text-muted-foreground">Dashboard</p>
      </div>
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
              <Avatar className="size-8">
                <AvatarFallback className="bg-muted text-xs font-medium">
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
          <DropdownMenuItem disabled>
            <User className="mr-2 size-4" />
            Profile
          </DropdownMenuItem>
          <DropdownMenuItem onClick={signOut} disabled={isPending}>
            <LogOut className="mr-2 size-4" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
