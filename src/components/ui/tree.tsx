"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TreeNode {
  id: string;
  label: string;
  icon?: LucideIcon;
  /** Right side: a count or a status. */
  end?: ReactNode;
  /** An empty list is a branch without anything in it. */
  children?: TreeNode[];
}

interface TreeProps {
  label: string;
  nodes: TreeNode[];
  selectedId?: string;
  onSelect: (id: string) => void;
  /** Branches that are open at first. */
  defaultOpen?: string[];
}

interface Row {
  node: TreeNode;
  level: number;
  parent?: string;
}

function getRows(nodes: TreeNode[], open: ReadonlySet<string>, level = 1, parent?: string): Row[] {
  return nodes.flatMap((node) => [
    { node, level, parent },
    ...(node.children && open.has(node.id) ? getRows(node.children, open, level + 1, node.id) : []),
  ]);
}

/** Things inside things: folders, departments, categories. Up and down go through it, left and right close and open. */
export function Tree({ label, nodes, selectedId, onSelect, defaultOpen = [] }: TreeProps) {
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set(defaultOpen));
  const [focusedId, setFocusedId] = useState<string>();
  const root = useRef<HTMLUListElement>(null);
  const rows = getRows(nodes, open);
  // The one row that Tab reaches. A closed branch can take the old one away.
  const reachable = [focusedId, selectedId].find((id) => rows.some(({ node }) => node.id === id)) ?? rows[0]?.node.id;

  function toggle(id: string, on = !open.has(id)) {
    const next = new Set(open);
    if (on) next.add(id);
    else next.delete(id);
    setOpen(next);
  }

  function focus(id: string | undefined) {
    if (!id) return;
    setFocusedId(id);
    root.current?.querySelector<HTMLElement>(`[data-node="${CSS.escape(id)}"]`)?.focus();
  }

  function onKeyDown(event: KeyboardEvent, { node, parent }: Row) {
    const index = rows.findIndex((row) => row.node.id === node.id);
    const isOpen = open.has(node.id);
    const actions: Record<string, () => void> = {
      ArrowDown: () => focus(rows[index + 1]?.node.id),
      ArrowUp: () => focus(rows[index - 1]?.node.id),
      Home: () => focus(rows[0].node.id),
      End: () => focus(rows.at(-1)?.node.id),
      ArrowRight: () => (node.children && !isOpen ? toggle(node.id, true) : node.children?.length && focus(rows[index + 1].node.id)),
      ArrowLeft: () => (node.children && isOpen ? toggle(node.id, false) : focus(parent)),
      Enter: () => onSelect(node.id),
      " ": () => onSelect(node.id),
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  }

  return (
    <ul ref={root} role="tree" aria-label={label} className="text-sm">
      {rows.map((row) => {
        const { node, level } = row;
        const { id, icon: Icon, children } = node;
        const isSelected = id === selectedId;
        return (
          <li
            key={id}
            role="treeitem"
            data-node={id}
            aria-level={level}
            aria-expanded={children && open.has(id)}
            aria-selected={isSelected}
            tabIndex={id === reachable ? 0 : -1}
            onFocus={() => setFocusedId(id)}
            onKeyDown={(event) => onKeyDown(event, row)}
            onClick={() => onSelect(id)}
            style={{ paddingLeft: `${(level - 1) * 1.25}rem` }}
            className={cn(
              "flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md pr-2 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset pointer-coarse:min-h-11",
              isSelected && "bg-primary-soft font-medium text-primary hover:bg-primary-soft"
            )}
          >
            {children ? (
              // The arrow keys do this for a keyboard, so it is only for pointers.
              <span
                aria-hidden="true"
                onClick={(event) => {
                  event.stopPropagation();
                  toggle(id);
                }}
                className="flex size-7 shrink-0 items-center justify-center rounded text-muted-foreground hover:text-foreground"
              >
                <ChevronRight className={cn("size-4 transition-transform", open.has(id) && "rotate-90")} />
              </span>
            ) : (
              <span className="w-7 shrink-0" />
            )}
            {Icon && <Icon className="size-4 shrink-0" aria-hidden="true" />}
            <span className="min-w-0 flex-1 truncate">{node.label}</span>
            {node.end && <span className="shrink-0 font-normal text-muted-foreground tabular-nums">{node.end}</span>}
          </li>
        );
      })}
    </ul>
  );
}
