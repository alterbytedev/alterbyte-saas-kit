"use client";

import { useState, type ReactNode } from "react";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { useTenantWords } from "@/components/providers/tenant-words-provider";
import { Button, Checkbox, Form, Input, InputGroup, InputGroupText, SubmitButton } from "@/components/ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  getRoleLevels,
  hasTenantRole,
  isTenantAdmin,
  ROLE_GROUPS,
  setRoleLevel,
  RANKS,
  TENANT_ROLES,
  type Permission,
  type PermissionGroup,
  type RoleLevels,
  type Rank,
  type TenantRole,
} from "@/lib/rbac";
import { updateRoleLevels } from "@/lib/server/platform-actions";
import { roleLevelsSchema } from "@/lib/validation/role-levels";
import { getPageName } from "@/lib/tenant-words";
import { cn } from "@/lib/utils";

const defaults = getRoleLevels();

/** Pages whose name, section or actions contain the text. */
function findGroups(query: string): readonly PermissionGroup[] {
  const text = query.trim().toLowerCase();
  return ROLE_GROUPS.filter(({ section, pages, actions }) =>
    [section, ...pages.map((page) => page.label), ...actions.map((action) => action.label)].some((value) =>
      value?.toLowerCase().includes(text)
    )
  );
}

/** These two always have everything, so nothing changes them, and a phone leaves them out to fit the others. */
const isFixed = (rank: Rank) => rank === "super-admin" || isTenantAdmin(rank);
const getColumnClass = (rank: Rank) => (isFixed(rank) ? "max-sm:hidden" : "max-sm:px-1");

const isSame = (a: RoleLevels, b: RoleLevels) =>
  (Object.keys(defaults) as Permission[]).every((permission) => a[permission] === b[permission]);

/**
 * Every page and action against every role, with a tick to change it. Ticks
 * follow each other: a higher role always has what a lower one has, and an
 * action comes with its page. Give it `key` from `levels`, so it starts again after saving.
 */
export function RoleMatrix({ levels }: { levels: RoleLevels }) {
  const words = useTenantWords();
  const [chosen, setChosen] = useState(levels);
  const [query, setQuery] = useState("");
  const groups = findGroups(query);
  const unsaved = !isSame(chosen, levels);

  function toggle(group: PermissionGroup, permission: Permission, role: TenantRole, on: boolean) {
    // Without the tick, the role above it is the lowest one left.
    const lowest = on ? role : TENANT_ROLES[TENANT_ROLES.indexOf(role) - 1];
    setChosen(setRoleLevel(chosen, group, permission, lowest));
  }

  const row = (group: PermissionGroup, permission: Permission, name: string, title: ReactNode) => (
    <TableRow key={permission}>
      <TableCell className="sticky left-0 z-10 bg-background py-2 whitespace-normal max-sm:min-w-32">
        {title}
        {chosen[permission] !== defaults[permission] && <span className="ml-2 text-xs text-primary">Changed</span>}
      </TableCell>
      {RANKS.map((rank) => (
        <TableCell key={rank} className={cn("text-center", getColumnClass(rank))}>
          <label className="inline-flex cursor-pointer p-2 pointer-coarse:p-3">
            <Checkbox
              aria-label={`${words.roles[rank]}: ${name}`}
              checked={rank === "super-admin" || hasTenantRole(rank, chosen[permission] ?? "admin")}
              disabled={isFixed(rank)}
              onChange={(event) => rank !== "super-admin" && toggle(group, permission, rank, event.target.checked)}
            />
          </label>
        </TableCell>
      ))}
    </TableRow>
  );

  return (
    <Form
      schema={roleLevelsSchema}
      action={updateRoleLevels}
      onSuccess={() => toast.success("Roles saved")}
      className="space-y-3"
    >
      {/* Also sends what the search hides. */}
      {Object.entries(chosen).map(([permission, role]) => (
        <input key={permission} type="hidden" name="levels" value={`${permission}=${role}`} />
      ))}
      <InputGroup className="sm:w-72">
        <InputGroupText>
          <Search aria-hidden="true" />
        </InputGroupText>
        <Input
          type="search"
          aria-label="Search pages and actions"
          placeholder="Search pages and actions"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          // Enter would save the form.
          onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
        />
      </InputGroup>
      <div className="overflow-hidden rounded-lg border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="sticky left-0 z-10">Page or action</TableHead>
              {RANKS.map((rank) => (
                <TableHead key={rank} className={cn("w-24 text-center", getColumnClass(rank))}>
                  {words.roles[rank]}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {groups.flatMap((group, index) => [
              group.section && group.section !== groups[index - 1]?.section && (
                <TableRow key={`section-${group.section}`} className="hover:bg-transparent">
                  <TableCell colSpan={RANKS.length + 1} className="pt-3 text-xs text-muted-foreground">
                    <span className="sticky left-3">{group.section}</span>
                  </TableCell>
                </TableRow>
              ),
              row(
                group,
                group.permission,
                `Open ${getPageName(group, words)}`,
                <>
                  <span className="font-medium">{getPageName(group, words)}</span>
                  {group.note && <span className="block text-xs text-muted-foreground">{group.note}</span>}
                  {group.pages.length > 2 && <PageNames pages={group.pages} />}
                </>
              ),
              ...group.actions.map(({ permission, label }) =>
                row(group, permission, label, <span className="pl-4">{label}</span>)
              ),
            ])}
            {groups.length === 0 && (
              <TableRow>
                <TableCell colSpan={RANKS.length + 1} className="text-muted-foreground">
                  No page matches your search.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="sticky bottom-0 z-20 flex flex-wrap items-center justify-end gap-2 bg-background py-3">
        <p className="mr-auto text-muted-foreground" role="status">
          {unsaved ? "You have changes that are not saved." : "Applies to everyone at once."}
        </p>
        <Button variant="outline" disabled={isSame(chosen, defaults)} onClick={() => setChosen(defaults)}>
          Reset to default
        </Button>
        <SubmitButton disabled={!unsaved}>Save changes</SubmitButton>
      </div>
    </Form>
  );
}

/** A tick that opens many pages names them, folded. */
function PageNames({ pages }: { pages: PermissionGroup["pages"] }) {
  return (
    <details>
      <summary className="w-fit cursor-pointer rounded-sm text-xs text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:py-2">
        Opens {pages.length} pages
      </summary>
      <p className="text-xs text-muted-foreground">{pages.map(({ label }) => label).join(", ")}</p>
    </details>
  );
}
