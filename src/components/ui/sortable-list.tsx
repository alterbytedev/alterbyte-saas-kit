"use client";

import { Fragment, useRef, useState, type ReactNode } from "react";
import { useDragSort } from "@/hooks/use-drag-sort";
import { moveItem, placeWithout } from "@/lib/reorder";
import { cn } from "@/lib/utils";
import { DragHandle, DropLine } from "./drag-handle";

interface SortableListProps<T> {
  label: string;
  items: T[];
  getId: (item: T) => string;
  getName: (item: T) => string;
  /** All items in their new order. */
  onReorder: (items: T[]) => void;
  children: (item: T) => ReactNode;
}

const LIST = "list";

/** A list that people put in their own order: steps, menu entries, priorities. */
export function SortableList<T>({ label, items, getId, getName, onReorder, children }: SortableListProps<T>) {
  const root = useRef<HTMLDivElement>(null);
  const [said, setSaid] = useState("");
  const { dragging, getHandle } = useDragSort({
    root,
    lists: [{ id: LIST, items: items.map(getId) }],
    onMove: (id, to) => {
      const item = items.find((entry) => getId(entry) === id);
      if (item) setSaid(`${getName(item)} moved to place ${to.index + 1} of ${items.length}`);
      onReorder(moveItem(items, id, to, { getId, getList: () => LIST, withList: (entry) => entry }));
    },
  });

  const movingAt = items.findIndex((item) => getId(item) === dragging?.id);
  return (
    <div ref={root}>
      <ul aria-label={label} data-drag-list={LIST} className="space-y-1">
        {items.map((item, index) => {
          const id = getId(item);
          const isMoving = dragging?.id === id;
          const line = !isMoving && placeWithout(index, movingAt) === dragging?.to.index;
          return (
            <Fragment key={id}>
              {line && <DropLine />}
              <li
                data-drag-item={id}
                className={cn(
                  "flex min-h-10 items-center gap-2 rounded-md border border-border bg-background pr-3 pl-1",
                  isMoving && "pointer-events-none relative z-20 opacity-90 shadow-lg"
                )}
              >
                <DragHandle label={getName(item)} {...getHandle(id, { list: LIST, index })} />
                <div className="min-w-0 flex-1">{children(item)}</div>
              </li>
            </Fragment>
          );
        })}
        {placeWithout(items.length, movingAt) === dragging?.to.index && <DropLine />}
      </ul>
      <p className="sr-only" role="status">{said}</p>
    </div>
  );
}
