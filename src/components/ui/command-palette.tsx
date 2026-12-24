"use client";

import { useId, useState, type KeyboardEvent } from "react";
import type { LucideIcon } from "lucide-react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "./input";
import { InputGroup, InputGroupText } from "./input-group";
import { Modal } from "./modal";

export interface CommandItem {
  id: string;
  label: string;
  /** Heading it stands under. */
  group: string;
  icon?: LucideIcon;
  /** Other words people may type for it. */
  keywords?: string;
  onSelect: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  placeholder?: string;
  items: CommandItem[];
}

/** Every word has to be somewhere. A name that starts with the text comes first. */
export function findCommands(items: CommandItem[], text: string): CommandItem[] {
  const query = text.trim().toLowerCase();
  if (!query) return items;
  const words = query.split(/\s+/);
  const found = items.filter(({ label, group, keywords = "" }) => {
    const all = `${label} ${group} ${keywords}`.toLowerCase();
    return words.every((word) => all.includes(word));
  });
  const starts = ({ label }: CommandItem) => label.toLowerCase().startsWith(query);
  return [...found.filter(starts), ...found.filter((item) => !starts(item))];
}

/** Go anywhere or do something by typing a part of its name. */
export function CommandPalette({ open, onOpenChange, title, ...props }: CommandPaletteProps) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} title={title} className="top-[10dvh] max-w-[min(94vw,34rem)] translate-y-0">
      {/* Mounted with the dialog, so it opens empty every time. */}
      {open && <Results {...props} onClose={() => onOpenChange(false)} />}
    </Modal>
  );
}

function Results({ items, placeholder = "Type a name", onClose }: { items: CommandItem[]; placeholder?: string; onClose: () => void }) {
  const [text, setText] = useState("");
  const [index, setIndex] = useState(0);
  const listId = useId();
  const found = findCommands(items, text);
  const current = found[Math.min(index, found.length - 1)];
  const optionId = (item: CommandItem) => `${listId}-${item.id}`;

  function choose(item: CommandItem) {
    onClose();
    item.onSelect();
  }

  function onKeyDown(event: KeyboardEvent) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step && found.length > 0) {
      event.preventDefault();
      const next = (found.indexOf(current) + step + found.length) % found.length;
      setIndex(next);
      document.getElementById(optionId(found[next]))?.scrollIntoView({ block: "nearest" });
    }
    if (event.key === "Enter" && current) {
      event.preventDefault();
      choose(current);
    }
  }

  return (
    <div className="space-y-2">
      <InputGroup>
        <InputGroupText><Search aria-hidden="true" /></InputGroupText>
        <Input
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={current && optionId(current)}
          aria-label={placeholder}
          placeholder={placeholder}
          autoComplete="off"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setIndex(0);
          }}
          onKeyDown={onKeyDown}
        />
      </InputGroup>
      <ul id={listId} role="listbox" aria-label="Results" className="max-h-[50dvh] overflow-y-auto overscroll-contain">
        {found.map((item, position) => (
          <li key={item.id} role="presentation">
            {!text && item.group !== found[position - 1]?.group && (
              <p className="px-2 pt-3 pb-1 text-xs text-muted-foreground">{item.group}</p>
            )}
            <div
              id={optionId(item)}
              role="option"
              aria-selected={item === current}
              onClick={() => choose(item)}
              onPointerMove={() => setIndex(position)}
              className={cn("flex min-h-9 cursor-pointer items-center gap-2.5 rounded-md px-2 pointer-coarse:min-h-11", item === current && "bg-accent")}
            >
              {item.icon && <item.icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
              <span className="truncate">{item.label}</span>
              {text && <span className="ml-auto shrink-0 text-xs text-muted-foreground">{item.group}</span>}
            </div>
          </li>
        ))}
      </ul>
      {found.length === 0 && <p role="status" className="px-2 py-4 text-center text-muted-foreground">Nothing has this name.</p>}
    </div>
  );
}
