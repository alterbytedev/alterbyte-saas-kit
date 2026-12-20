"use client";

import { useState, type ReactNode } from "react";
import { Check, Minus } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Permission } from "@/lib/rbac";
import type { RoleSummary } from "@/lib/types";
import { findGroups, PageAddresses, PermissionSearch } from "./permission-search";

/** Every page and action against every role. The first column stays put while scrolling. */
export function RoleMatrix({ roles }: { roles: RoleSummary[] }) {
  const [query, setQuery] = useState("");
  const groups = findGroups(query);

  const row = (permission: Permission, title: ReactNode) => (
    <TableRow key={permission}>
      <TableCell className="sticky left-0 z-10 bg-background py-2 whitespace-normal max-sm:min-w-40">
        {title}
      </TableCell>
      {roles.map((role) => {
        const allowed = role.permissions.includes(permission);
        const Icon = allowed ? Check : Minus;
        return (
          <TableCell key={role.id}>
            <Icon
              className={allowed ? "size-4 text-primary" : "size-4 text-muted-foreground"}
              aria-label={allowed ? "Allowed" : "Not allowed"}
            />
          </TableCell>
        );
      })}
    </TableRow>
  );

  return (
    <div className="space-y-2">
      <div className="sm:w-72">
        <PermissionSearch value={query} onChange={setQuery} />
      </div>
      <div className="overflow-hidden rounded-lg border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="sticky left-0 z-10">Page</TableHead>
              {roles.map((role) => (
                <TableHead key={role.id}>{role.label}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {groups.flatMap((group) => [
              row(
                group.permission,
                <>
                  <span className="font-medium">{group.label}</span>
                  <PageAddresses pages={group.pages} />
                </>
              ),
              ...group.actions.map(({ permission, label }) =>
                row(permission, <span className="block pl-4">{label}</span>)
              ),
            ])}
            {groups.length === 0 && (
              <TableRow>
                <TableCell colSpan={roles.length + 1} className="text-muted-foreground">
                  No page matches your search.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
