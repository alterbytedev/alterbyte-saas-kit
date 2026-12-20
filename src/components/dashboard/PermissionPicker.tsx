"use client";

import { useState } from "react";
import { Checkbox } from "@/components/ui";
import type { Permission, PermissionGroup } from "@/lib/rbac";
import { findGroups, PageAddresses, PermissionSearch } from "./permission-search";

interface PermissionPickerProps {
  defaultValue?: readonly string[];
  disabled?: boolean;
}

/**
 * Every dashboard page with what a role may do there. Sends the choice with the
 * form around it, as `permissions`.
 */
export function PermissionPicker({ defaultValue = [], disabled }: PermissionPickerProps) {
  const [selected, setSelected] = useState<ReadonlySet<string>>(() => new Set(defaultValue));
  const [query, setQuery] = useState("");
  const groups = findGroups(query);

  /** An action without its page is of no use, so the two follow each other. */
  function toggle(group: PermissionGroup, permission: Permission, on: boolean) {
    const next = new Set(selected);
    if (on) {
      next.add(permission).add(group.permission);
    } else {
      next.delete(permission);
      if (permission === group.permission) {
        group.actions.forEach((action) => next.delete(action.permission));
      }
    }
    setSelected(next);
  }

  return (
    <fieldset disabled={disabled} className="space-y-2">
      <legend className="mb-1 text-sm font-medium">Pages and actions</legend>
      {/* Also sends what the search hides. */}
      {[...selected].map((permission) => (
        <input key={permission} type="hidden" name="permissions" value={permission} />
      ))}
      <PermissionSearch value={query} onChange={setQuery} />
      {groups.length === 0 && (
        <p className="py-2 text-muted-foreground">No page matches your search.</p>
      )}
      {groups.map((group, index) => (
        <div key={group.permission}>
          {group.section && group.section !== groups[index - 1]?.section && (
            <p className="pt-2 pb-1 text-xs text-muted-foreground">{group.section}</p>
          )}
          <div className="rounded-md border border-border px-3 py-2">
            <label className="flex cursor-pointer items-center gap-2.5 font-medium pointer-coarse:min-h-9">
              <Checkbox
                checked={selected.has(group.permission)}
                onChange={(event) => toggle(group, group.permission, event.target.checked)}
              />
              {group.label}
            </label>
            <div className="space-y-1 pl-6.5">
              <PageAddresses pages={group.pages} />
              {group.note && <p className="text-xs text-warning">{group.note}</p>}
              {group.actions.length > 0 && (
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  {group.actions.map(({ permission, label }) => (
                    <label
                      key={permission}
                      className="flex cursor-pointer items-center gap-2 pointer-coarse:min-h-9"
                    >
                      <Checkbox
                        checked={selected.has(permission)}
                        onChange={(event) => toggle(group, permission, event.target.checked)}
                      />
                      {label}
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </fieldset>
  );
}
