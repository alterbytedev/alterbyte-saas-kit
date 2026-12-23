"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from "react";
import type { Place } from "@/lib/reorder";

const EDGE = 48;

interface DragSortOptions {
  root: RefObject<HTMLElement | null>;
  /** The ids in each list, in order. */
  lists: { id: string; items: string[] }[];
  onMove: (id: string, to: Place) => void;
}

/**
 * Moves items within and between lists, by mouse, touch or keyboard. Give each
 * list `data-drag-list`, each item `data-drag-item` and its handle `getHandle`.
 * Used by `Board` and `SortableList`.
 */
export function useDragSort({ root, lists, onMove }: DragSortOptions) {
  const [dragging, setDragging] = useState<{ id: string; to: Place }>();
  const stop = useRef<() => void>(undefined);
  useEffect(() => () => stop.current?.(), []);

  function findPlace(id: string, x: number, y: number): Place | undefined {
    const boxes = [...(root.current?.querySelectorAll<HTMLElement>("[data-drag-list]") ?? [])].map((element) => ({
      element,
      rect: element.getBoundingClientRect(),
    }));
    const distance = ({ left, right }: DOMRect) => Math.max(left - x, 0, x - right);
    const nearest = boxes.sort((a, b) => distance(a.rect) - distance(b.rect))[0]?.element;
    if (!nearest) return undefined;
    const others = [...nearest.querySelectorAll<HTMLElement>("[data-drag-item]")].filter((item) => item.dataset.dragItem !== id);
    const index = others.filter((item) => {
      const { top, height } = item.getBoundingClientRect();
      return top + height / 2 < y;
    }).length;
    return { list: nearest.dataset.dragList!, index };
  }

  function start(id: string, from: Place, event: PointerEvent<HTMLElement>) {
    const item = event.currentTarget.closest<HTMLElement>("[data-drag-item]");
    if (event.button !== 0 || !item) return;
    event.preventDefault();
    event.currentTarget.focus();
    const scroller = root.current;
    const origin = { x: event.clientX, y: event.clientY, left: scroller?.scrollLeft ?? 0, top: window.scrollY };
    let pointer = { x: event.clientX, y: event.clientY };
    let to = from;
    setDragging({ id, to });

    const follow = () => {
      const x = pointer.x - origin.x + (scroller?.scrollLeft ?? 0) - origin.left;
      const y = pointer.y - origin.y + window.scrollY - origin.top;
      item.style.transform = `translate(${x}px, ${y}px)`;
      const next = findPlace(id, pointer.x, pointer.y);
      if (next && (next.list !== to.list || next.index !== to.index)) {
        to = next;
        setDragging({ id, to });
      }
    };
    const onPointer = (move: globalThis.PointerEvent) => {
      pointer = { x: move.clientX, y: move.clientY };
      follow();
    };
    // Scrolls on while the item is held at an edge.
    const timer = setInterval(() => {
      const box = scroller?.getBoundingClientRect();
      const side = !box ? 0 : pointer.x > box.right - EDGE ? 12 : pointer.x < box.left + EDGE ? -12 : 0;
      const down = pointer.y > window.innerHeight - EDGE ? 12 : pointer.y < EDGE ? -12 : 0;
      if (side) scroller?.scrollBy(side, 0);
      if (down) window.scrollBy(0, down);
      if (side || down) follow();
    }, 16);

    const listeners = new AbortController();
    const end = (drop: boolean) => {
      listeners.abort();
      clearInterval(timer);
      item.style.transform = "";
      stop.current = undefined;
      setDragging(undefined);
      if (drop && (to.list !== from.list || to.index !== from.index)) onMove(id, to);
    };
    stop.current = () => end(false);
    const { signal } = listeners;
    window.addEventListener("pointermove", onPointer, { signal });
    window.addEventListener("pointerup", () => end(true), { signal });
    window.addEventListener("pointercancel", () => end(false), { signal });
    window.addEventListener("keydown", (key) => key.key === "Escape" && end(false), { signal });
  }

  /** Arrow keys move the item at once: there is nothing to pick up or drop. */
  function onKeyDown(id: string, { list, index }: Place, event: KeyboardEvent) {
    const at = lists.findIndex((entry) => entry.id === list);
    const beside = lists[at + (event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0)];
    const to =
      event.key === "ArrowUp" && index > 0
        ? { list, index: index - 1 }
        : event.key === "ArrowDown" && index < lists[at].items.length - 1
          ? { list, index: index + 1 }
          : beside && beside.id !== list
            ? { list: beside.id, index: Math.min(index, beside.items.length) }
            : undefined;
    if (!event.key.startsWith("Arrow")) return;
    event.preventDefault();
    if (!to) return;
    onMove(id, to);
    // In another list React makes the item new, so the focus has to follow it.
    requestAnimationFrame(() =>
      root.current?.querySelector<HTMLElement>(`[data-drag-item="${CSS.escape(id)}"] [data-drag-handle]`)?.focus()
    );
  }

  return {
    dragging,
    getHandle: (id: string, from: Place) => ({
      "data-drag-handle": "",
      onPointerDown: (event: PointerEvent<HTMLElement>) => start(id, from, event),
      onKeyDown: (event: KeyboardEvent) => onKeyDown(id, from, event),
    }),
  };
}
