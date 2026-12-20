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

export interface WorkspaceSwitcherProps {
  workspaces: readonly ActiveWorkspace[];
  active: ActiveWorkspace;
  /** Shows the link to the workspace page. */
  canOpenSettings: boolean;
}

/** Shows which workspace the page is about, and changes it. */
export function WorkspaceSwitcher({ workspaces, active, canOpenSettings }: WorkspaceSwitcherProps) {
  const [pending, startTransition] = useTransition();

  function choose(id: string) {
    if (id === active.id) return;
    startTransition(async () => {
      const result = await switchWorkspace(id);
      if (result?.error) toast.error(result.error);
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={(props) => (
          <Button variant="ghost" loading={pending} className="max-w-44 min-w-0" {...props}>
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
