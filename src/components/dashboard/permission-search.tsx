"use client";

import { Search } from "lucide-react";
import { Input, InputGroup, InputGroupText } from "@/components/ui";
import { PERMISSION_GROUPS, type PermissionGroup } from "@/lib/rbac";

/** Pages whose name, address or actions contain the text. */
export function findGroups(query: string): readonly PermissionGroup[] {
  const text = query.trim().toLowerCase();
  if (!text) return PERMISSION_GROUPS;
  return PERMISSION_GROUPS.filter(({ section, pages, actions }) =>
    [section, ...pages.flatMap((page) => [page.label, page.href]), ...actions.map((a) => a.label)].some(
      (value) => value?.toLowerCase().includes(text)
    )
  );
}

export function PermissionSearch({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <InputGroup>
      <InputGroupText>
        <Search aria-hidden="true" />
      </InputGroupText>
      <Input
        type="search"
        aria-label="Search pages"
        placeholder="Search pages or addresses"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        // Inside a form, Enter would save it.
        onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
      />
    </InputGroup>
  );
}

const SHOWN = 2;

/** Addresses a permission opens. A long list is folded. */
export function PageAddresses({ pages }: { pages: PermissionGroup["pages"] }) {
  const line = (href: string) => (
    <code key={href} className="block font-mono text-xs wrap-anywhere text-muted-foreground">
      {href}
    </code>
  );
  const rest = pages.slice(SHOWN);

  return (
    <div>
      {pages.slice(0, SHOWN).map(({ href }) => line(href))}
      {rest.length > 0 && (
        <details>
          <summary className="w-fit cursor-pointer rounded-sm text-xs text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:py-2">
            {rest.length} more {rest.length === 1 ? "page" : "pages"}
          </summary>
          {rest.map(({ href }) => line(href))}
        </details>
      )}
    </div>
  );
}
