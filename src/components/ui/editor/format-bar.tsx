"use client";

import { useState, type KeyboardEvent } from "react";
import { Toolbar } from "@base-ui/react/toolbar";
import type { ChainedCommands, Editor } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";
import { Bold, Check, Heading2, Heading3, Italic, Link2, List, ListOrdered, Quote, Unlink, X, type LucideIcon } from "lucide-react";
import { isSafeLink } from "@/lib/rich-text";
import { cn } from "@/lib/utils";
import { Button } from "../button";
import { Tooltip } from "../tooltip";

interface Format {
  label: string;
  /** As people see it. Tiptap has these keys. */
  keys?: string;
  icon: LucideIcon;
  isOn: (editor: Editor) => boolean;
  run?: (chain: ChainedCommands) => ChainedCommands;
}

const FORMATS = {
  bold: { label: "Bold", keys: "Ctrl+B", icon: Bold, isOn: (editor) => editor.isActive("bold"), run: (chain) => chain.toggleBold() },
  italic: { label: "Italic", keys: "Ctrl+I", icon: Italic, isOn: (editor) => editor.isActive("italic"), run: (chain) => chain.toggleItalic() },
  link: { label: "Link", keys: "Ctrl+K", icon: Link2, isOn: (editor) => editor.isActive("link") },
  heading: { label: "Heading", icon: Heading2, isOn: (editor) => editor.isActive("heading", { level: 2 }), run: (chain) => chain.toggleHeading({ level: 2 }) },
  subheading: { label: "Small heading", icon: Heading3, isOn: (editor) => editor.isActive("heading", { level: 3 }), run: (chain) => chain.toggleHeading({ level: 3 }) },
  bullets: { label: "Bulleted list", icon: List, isOn: (editor) => editor.isActive("bulletList"), run: (chain) => chain.toggleBulletList() },
  numbers: { label: "Numbered list", icon: ListOrdered, isOn: (editor) => editor.isActive("orderedList"), run: (chain) => chain.toggleOrderedList() },
  quote: { label: "Quote", icon: Quote, isOn: (editor) => editor.isActive("blockquote"), run: (chain) => chain.toggleBlockquote() },
} satisfies Record<string, Format>;

export type FormatName = keyof typeof FORMATS;

interface FormatBarProps {
  editor: Editor;
  formats: readonly FormatName[];
  isLinkOpen: boolean;
  onLinkOpenChange: (open: boolean) => void;
  isDisabled?: boolean;
  className?: string;
}

/** Buttons that format the selected words. Alt+F10 goes to them from the text, Escape goes back. */
export function FormatBar({ editor, formats, isLinkOpen, onLinkOpenChange, isDisabled, className }: FormatBarProps) {
  const active = useEditorState({
    editor,
    selector: ({ editor: current }) => formats.filter((name) => FORMATS[name].isOn(current)),
  });

  if (isLinkOpen) return <LinkForm editor={editor} onClose={() => onLinkOpenChange(false)} className={className} />;

  return (
    <Toolbar.Root
      aria-label="Formatting"
      data-format-bar=""
      disabled={isDisabled}
      className={cn("flex flex-wrap gap-0.5", className)}
      onKeyDown={(event) => event.key === "Escape" && editor.commands.focus()}
    >
      {formats.map((name) => {
        const { label, keys, icon: Icon, run }: Format = FORMATS[name];
        return (
          <Tooltip key={name} text={keys ? `${label} (${keys})` : label}>
            <Toolbar.Button
              render={<Button variant="ghost" size="icon" className="aria-pressed:bg-primary-soft aria-pressed:text-primary" />}
              aria-label={label}
              aria-pressed={active.includes(name)}
              // The words stay selected.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => (run ? run(editor.chain().focus()).run() : onLinkOpenChange(true))}
            >
              <Icon />
            </Toolbar.Button>
          </Tooltip>
        );
      })}
    </Toolbar.Root>
  );
}

/** People type "company.com" or an email address. */
function completeAddress(text: string): string {
  const address = text.trim();
  if (/^[^\s@/:]+@[^\s@/]+\.[^\s@/]+$/.test(address)) return `mailto:${address}`;
  return /^[a-z][a-z\d+.-]*:/i.test(address) && !/^[^/]+:\d/.test(address) ? address : `https://${address}`;
}

/** Stands in the place of the buttons, so it needs no room of its own. */
function LinkForm({ editor, onClose, className }: { editor: Editor; onClose: () => void; className?: string }) {
  const current = (editor.getAttributes("link").href as string | undefined) ?? "";
  const [address, setAddress] = useState(current);
  const [isWrong, setIsWrong] = useState(false);

  function close() {
    onClose();
    editor.commands.focus();
  }

  function save() {
    const href = completeAddress(address);
    if (!isSafeLink(href)) return setIsWrong(true);
    const chain = editor.chain().focus().extendMarkRange("link");
    // Without selected words the address itself becomes the text.
    if (editor.state.selection.empty && !current) chain.insertContent({ type: "text", text: address.trim(), marks: [{ type: "link", attrs: { href } }] }).run();
    else chain.setLink({ href }).run();
    onClose();
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== "Enter" && event.key !== "Escape") return;
    // Not for the form or dialog around the editor.
    event.preventDefault();
    event.stopPropagation();
    if (event.key === "Enter") save();
    else close();
  }

  return (
    <div className={cn("flex items-center gap-0.5", className)}>
      <input
        autoFocus
        // Not `type="url"`: "company.com" is fine here.
        inputMode="url"
        aria-label="Address of the link"
        aria-invalid={isWrong || undefined}
        placeholder={isWrong ? "Use an address like company.com" : "company.com"}
        value={address}
        onChange={(event) => {
          setAddress(event.target.value);
          setIsWrong(false);
        }}
        onKeyDown={onKeyDown}
        className="h-8 w-56 min-w-0 flex-1 rounded-md bg-transparent px-2 text-base outline-none placeholder:text-muted-foreground aria-invalid:text-destructive aria-invalid:placeholder:text-destructive pointer-coarse:h-10 md:text-sm"
      />
      <Button variant="ghost" size="icon" aria-label="Save link" onClick={save}><Check /></Button>
      {current && (
        <Button
          variant="ghost"
          size="icon"
          aria-label="Remove link"
          onClick={() => {
            editor.chain().focus().extendMarkRange("link").unsetLink().run();
            onClose();
          }}
        >
          <Unlink />
        </Button>
      )}
      <Button variant="ghost" size="icon" aria-label="Cancel" onClick={close}><X /></Button>
    </div>
  );
}
