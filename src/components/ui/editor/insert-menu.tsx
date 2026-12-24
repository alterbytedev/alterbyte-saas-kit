"use client";

import { useEffect, useRef } from "react";
import type { ChainedCommands, Editor } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";
import { Code, ImagePlus, List, ListOrdered, Minus, Plus, type LucideIcon } from "lucide-react";
import { Button } from "../button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../dropdown-menu";
import { PICTURE_ACCEPT } from "./pictures";

const PARTS: { label: string; icon: LucideIcon; run: (chain: ChainedCommands) => ChainedCommands }[] = [
  { label: "Bulleted list", icon: List, run: (chain) => chain.toggleBulletList() },
  { label: "Numbered list", icon: ListOrdered, run: (chain) => chain.toggleOrderedList() },
  { label: "Code", icon: Code, run: (chain) => chain.toggleCodeBlock() },
  { label: "Divider", icon: Minus, run: (chain) => chain.setHorizontalRule() },
];

interface InsertMenuProps {
  editor: Editor;
  /** Leave out when the text may have no pictures. */
  onPictures?: (files: File[]) => void;
}

/** The + next to an empty line. Its parent has to be `relative` and start where the editor starts. */
export function InsertMenu({ editor, onPictures }: InsertMenuProps) {
  const own = useRef<HTMLDivElement>(null);
  const files = useRef<HTMLInputElement>(null);
  /** Where the empty line with the cursor starts, or nothing when there is none. */
  const line = useEditorState({
    editor,
    selector: ({ editor: { state } }) => {
      const { $from, empty } = state.selection;
      return empty && $from.depth === 1 && $from.parent.type.name === "paragraph" && $from.parent.content.size === 0 ? $from.before() : null;
    },
  });

  useEffect(() => {
    const place = () => {
      const element = line === null || editor.isDestroyed ? null : editor.view.nodeDOM(line);
      if (own.current && element instanceof HTMLElement) own.current.style.top = `${element.offsetTop + element.offsetHeight / 2}px`;
    };
    place();
    // A picture above it can come in later and move the line.
    const observer = new ResizeObserver(place);
    observer.observe(editor.view.dom);
    return () => observer.disconnect();
  }, [editor, line]);

  return (
    <div ref={own} hidden={line === null} className="absolute right-0 z-10 -translate-y-1/2 md:right-auto md:-left-11">
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="outline" size="icon" className="rounded-full" aria-label="Add a picture, list, code or divider" data-insert-menu="" />}
        >
          <Plus />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-44" finalFocus={() => editor.view.dom}>
          {onPictures && <DropdownMenuItem onClick={() => files.current?.click()}><ImagePlus />Picture</DropdownMenuItem>}
          {PARTS.map(({ label, icon: Icon, run }) => (
            <DropdownMenuItem key={label} onClick={() => run(editor.chain()).run()}><Icon />{label}</DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {onPictures && (
        <input
          ref={files}
          type="file"
          aria-label="Pictures to add"
          tabIndex={-1}
          multiple
          accept={PICTURE_ACCEPT}
          className="hidden"
          onChange={({ target }) => {
            onPictures([...(target.files ?? [])]);
            // Lets the same file be chosen again after it was removed.
            target.value = "";
          }}
        />
      )}
    </div>
  );
}
