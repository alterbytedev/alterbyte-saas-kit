"use client";

import { useTransition } from "react";
import { Building2, Check, ChevronsUpDown, Settings, UserRound } from "lucide-react";
import { toast } from "sonner";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Link,
} from "@/components/ui";
import { switchWorkspace } from "@/lib/server/workspace-actions";
import type { ActiveWorkspace } from "@/lib/workspace-roles";
import { cn } from "@/lib/utils";

export interface WorkspaceSwitcherProps {
  workspaces: readonly ActiveWorkspace[];
  active: ActiveWorkspace;
  /** Shows the link to the workspace page. */
  canOpenSettings: boolean;
  /** Draws the eye to the button, until the menu is opened. */
  highlighted?: boolean;
  onSeen?: () => void;
}

/** Shows which workspace the page is about, and changes it. */
export function WorkspaceSwitcher({ workspaces, active, canOpenSettings, highlighted, onSeen }: WorkspaceSwitcherProps) {
  const [pending, startTransition] = useTransition();
  const ActiveIcon = active.kind === "company" ? Building2 : UserRound;

  function choose(id: string) {
    if (id === active.id) return;
    startTransition(async () => {
      const result = await switchWorkspace(id);
      if (result?.error) toast.error(result.error);
    });
  }

  return (
      <DropdownMenu onOpenChange={(open) => open && highlighted && onSeen?.()}>
        <DropdownMenuTrigger
          render={(props) => (
            <Button
              variant="outline"
              loading={pending}
              className={cn(
                "max-w-48 min-w-0 gap-1.5 pl-1",
                highlighted && "ring-2 ring-ring motion-safe:animate-pulse"
              )}
              {...props}
            >
              <span
                className={cn(
                  "flex size-5 shrink-0 items-center justify-center rounded",
                  active.kind === "company" ? "bg-primary text-primary-foreground" : "bg-accent text-muted-foreground"
                )}
              >
                <ActiveIcon className="size-3" aria-hidden="true" />
              </span>
              <span className="sr-only">Workspace:</span>
              <span className="truncate">{active.name}</span>
              <ChevronsUpDown className="text-muted-foreground" />
            </Button>
          )}
        />
      <DropdownMenuContent align="end" className="w-60">
        {workspaces.map((workspace) => {
          const Icon = workspace.kind === "company" ? Building2 : UserRound;
          return (
            <DropdownMenuItem key={workspace.id} onClick={() => choose(workspace.id)}>
              <Icon className="mr-2 size-4" />
              <span className="min-w-0 flex-1 truncate">{workspace.name}</span>
              {workspace.id === active.id && <Check className="size-4" aria-label="Current" />}
            </DropdownMenuItem>
          );
        })}
        {canOpenSettings && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem render={<Link href="/dashboard/workspace" />}>
              <Settings className="mr-2 size-4" />
              Workspace settings
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
      </DropdownMenu>

  );
}
