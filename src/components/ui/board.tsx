"use client";

import { Fragment, useRef, useState, type ReactNode } from "react";
import { useDragSort } from "@/hooks/use-drag-sort";
import { placeWithout, type Place } from "@/lib/reorder";
import { cn } from "@/lib/utils";
import { DragHandle, DropLine } from "./drag-handle";

export interface BoardColumn {
  id: string;
  title: string;
  /** Marks the column when it holds more than this. */
  limit?: number;
}

interface BoardProps<T> {
  /** What is on the board, for screen readers. */
  label: string;
  columns: BoardColumn[];
  items: T[];
  getId: (item: T) => string;
  getColumn: (item: T) => string;
  /** Short name, said when the item moves. */
  getName: (item: T) => string;
  /** `to.index` counts the other items above it. `moveItem` from `@/lib/reorder` gives the new list. */
  onMove: (id: string, to: Place) => void;
  children: (item: T) => ReactNode;
}

/** Cards in columns, moved by dragging or with the arrow keys. For work that goes through a few states. */
export function Board<T>({ label, columns, items, getId, getColumn, getName, onMove, children }: BoardProps<T>) {
  const root = useRef<HTMLDivElement>(null);
  const [said, setSaid] = useState("");
  const inColumn = (id: string) => items.filter((item) => getColumn(item) === id);
  const { dragging, getHandle } = useDragSort({
    root,
    lists: columns.map(({ id }) => ({ id, items: inColumn(id).map(getId) })),
    onMove: (id, to) => {
      const item = items.find((entry) => getId(entry) === id);
      const column = columns.find((entry) => entry.id === to.list);
      if (item && column) setSaid(`${getName(item)} moved to ${column.title}, place ${to.index + 1}`);
      onMove(id, to);
    },
  });

  return (
    // `relative` keeps the hidden texts inside. Without it a full column makes the page scroll sideways.
    <div ref={root} role="group" aria-label={label} className="relative overflow-x-auto pb-2">
      <div className="flex w-max min-w-full items-start gap-3">
        {columns.map((column) => {
          const cards = inColumn(column.id);
          const isFull = column.limit !== undefined && cards.length > column.limit;
          const movingAt = cards.findIndex((item) => getId(item) === dragging?.id);
          const isTarget = dragging?.to.list === column.id;
          return (
            <section key={column.id} aria-label={column.title} className="w-60 max-w-[80vw] flex-1 shrink-0 rounded-lg bg-muted p-2">
              <h2 className="flex justify-between gap-2 px-1 pb-2 font-medium">
                {column.title}
                <span className={cn("tabular-nums", isFull ? "font-medium text-destructive" : "text-muted-foreground")}>
                  {cards.length}
                  {column.limit !== undefined && ` of ${column.limit}`}
                  {isFull && <span className="sr-only">, over the limit</span>}
                </span>
              </h2>
              <ul data-drag-list={column.id} className="min-h-16 space-y-2">
                {cards.map((item, index) => {
                  const id = getId(item);
                  const isMoving = dragging?.id === id;
                  const line = isTarget && !isMoving && placeWithout(index, movingAt) === dragging.to.index;
                  return (
                    <Fragment key={id}>
                      {line && <DropLine />}
                      <li
                        data-drag-item={id}
                        className={cn(
                          "relative rounded-md border border-border bg-background py-2 pr-9 pl-3",
                          isMoving && "pointer-events-none z-20 opacity-90 shadow-lg"
                        )}
                      >
                        {children(item)}
                        <DragHandle label={getName(item)} className="absolute top-1 right-1" {...getHandle(id, { list: column.id, index })} />
                      </li>
                    </Fragment>
                  );
                })}
                {isTarget && placeWithout(cards.length, movingAt) === dragging.to.index && <DropLine />}
              </ul>
            </section>
          );
        })}
      </div>
      <p className="sr-only" role="status">{said}</p>
    </div>
  );
}
