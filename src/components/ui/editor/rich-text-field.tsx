"use client";

import { useRef, useState, type ComponentProps } from "react";
import { EditorContent } from "@tiptap/react";
import { isEmptyRichText, type RichTextContent } from "@/lib/rich-text";
import { cn } from "@/lib/utils";
import { RichText, smallRichTextClass } from "../rich-text";
import { useFormReset, useRecheck } from "../use-form-control";
import { getContent } from "./content";
import { FormatBar } from "./format-bar";
import { useRichTextEditor } from "./use-rich-text-editor";

/** What `FormField` hands to its control. */
type FieldProps = Pick<ComponentProps<"div">, "id" | "aria-invalid" | "aria-describedby"> & { "aria-required"?: boolean; "aria-label"?: string };

interface RichTextFieldProps extends FieldProps {
  /** Sends the text with the form around it. The schema reads it with `richText()`. */
  name?: string;
  defaultValue?: RichTextContent;
  /** `undefined` when nothing is written. */
  onValueChange?: (content: RichTextContent | undefined) => void;
  placeholder?: string;
  disabled?: boolean;
}

const FORMATS = ["bold", "italic", "link", "heading", "bullets", "numbers", "quote"] as const;

/** For some paragraphs with light formatting, in a form. For a whole article use `ArticleEditor`. */
export function RichTextField({ id, name, defaultValue, onValueChange, placeholder = "", disabled = false, ...aria }: RichTextFieldProps) {
  const [value, setValue] = useState(defaultValue ? JSON.stringify(defaultValue) : "");
  const frame = useRef<HTMLDivElement>(null);
  const isInvalid = aria["aria-invalid"] ? "true" : "false";

  const { editor, isLinkOpen, setLinkOpen } = useRichTextEditor({
    content: defaultValue,
    placeholder,
    isDisabled: disabled,
    attributes: {
      ...(id && { id, "aria-labelledby": `${id}-label` }),
      ...(aria["aria-label"] && { "aria-label": aria["aria-label"] }),
      ...(aria["aria-describedby"] && { "aria-describedby": aria["aria-describedby"] }),
      ...(aria["aria-required"] && { "aria-required": "true" }),
      "aria-invalid": isInvalid,
    },
    className: cn("min-h-28 px-3 py-2", smallRichTextClass),
    onChange: (current) => {
      const content = getContent(current);
      const isEmpty = isEmptyRichText(content);
      setValue(isEmpty ? "" : JSON.stringify(content));
      onValueChange?.(isEmpty ? undefined : content);
    },
  });
  useRecheck(value);
  useFormReset(frame, () => editor?.commands.setContent(defaultValue ?? null, { emitUpdate: true }));

  return (
    <div
      ref={frame}
      data-invalid={isInvalid}
      className={cn(
        "overflow-hidden rounded-md border border-input focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30 data-[invalid=true]:border-destructive dark:bg-input/30",
        disabled && "cursor-not-allowed opacity-50"
      )}
      onKeyDown={(event) => {
        if (event.key !== "F10" || !event.altKey) return;
        event.preventDefault();
        frame.current?.querySelector<HTMLElement>("[data-format-bar] button")?.focus();
      }}
    >
      <div className="min-h-9 border-b border-border p-0.5 pointer-coarse:min-h-11">
        {editor && <FormatBar editor={editor} formats={FORMATS} isDisabled={disabled} isLinkOpen={isLinkOpen} onLinkOpenChange={setLinkOpen} />}
      </div>
      <div className="max-h-96 overflow-y-auto">
        {editor ? <EditorContent editor={editor} /> : <div className="min-h-28 px-3 py-2">{defaultValue && <RichText content={defaultValue} size="sm" />}</div>}
      </div>
      {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
    </div>
  );
}
