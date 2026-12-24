"use client";

import { useDeferredValue, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent } from "react";
import type { Editor } from "@tiptap/core";
import { TextSelection, type EditorState } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { EditorContent, useEditorState } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import { useAutoSave } from "@/hooks/use-auto-save";
import type { ActionResult } from "@/lib/forms";
import { countWords, getReadingMinutes, isEmptyRichText, type RichTextContent } from "@/lib/rich-text";
import { cn } from "@/lib/utils";
import { Button } from "../button";
import { RichText } from "../rich-text";
import { countPending, getContent } from "./content";
import { FormatBar } from "./format-bar";
import { InsertMenu } from "./insert-menu";
import type { PictureHandlers } from "./picture-loader";
import { useRichTextEditor } from "./use-rich-text-editor";

export interface Article {
  title: string;
  subtitle: string;
  /** `undefined` while nothing is written. */
  body?: RichTextContent;
}

interface ArticleEditorProps extends PictureHandlers {
  /** What to start with. Later changes to it are not shown. */
  article?: Article;
  /** Runs by itself, two seconds after the last change. Usually a server action. */
  onSave: (article: Article) => Promise<ActionResult>;
  hasSubtitle?: boolean;
  placeholder?: string;
}

const FORMATS = ["bold", "italic", "link", "heading", "subheading", "quote"] as const;
const SAVE_TEXT = { idle: "", waiting: "Not saved yet", saving: "Saving", saved: "Saved", failed: "Not saved" };

/** Only for words. A picture and a block of code have nothing to make bold. */
function hasWordsSelected({ editor, view, state, element, from, to }: { editor: Editor; view: EditorView; state: EditorState; element: HTMLElement; from: number; to: number }) {
  return (
    editor.isEditable &&
    state.selection instanceof TextSelection &&
    !editor.isActive("codeBlock") &&
    state.doc.textBetween(from, to).trim() !== "" &&
    (view.hasFocus() || element.contains(document.activeElement))
  );
}

/** One line that wraps, without a frame. */
function TitleLine({ className, onChange, onEnter, ...props }: Omit<ComponentProps<"textarea">, "onChange"> & { onChange: (text: string) => void; onEnter: () => void }) {
  return (
    <textarea
      rows={1}
      onChange={(event) => onChange(event.target.value.includes("\n") ? event.target.value.split("\n").map((line) => line.trim()).filter(Boolean).join(" ") : event.target.value)}
      onKeyDown={(event) => {
        if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
        event.preventDefault();
        onEnter();
      }}
      className={cn("block field-sizing-content w-full resize-none bg-transparent outline-none placeholder:text-muted-foreground", className)}
      {...props}
    />
  );
}

/**
 * An empty page to write a whole article on: title, subtitle and text. Select
 * words to format them, use the + on an empty line for the rest, paste text with
 * its pictures. Saves by itself. Show the result with `RichText`.
 */
export function ArticleEditor({ article, onSave, onImageUpload, onImageImport, hasSubtitle = true, placeholder = "Write your text" }: ArticleEditorProps) {
  const [title, setTitle] = useState(article?.title ?? "");
  const [subtitle, setSubtitle] = useState(article?.subtitle ?? "");
  const own = useRef<HTMLDivElement>(null);
  const subtitleLine = useRef<HTMLTextAreaElement>(null);
  const pictures = useMemo(() => ({ onImageUpload, onImageImport }), [onImageUpload, onImageImport]);
  const { editor, isLinkOpen, setLinkOpen, addPictures } = useRichTextEditor({
    content: article?.body,
    placeholder,
    pictures,
    attributes: { "aria-label": "Text" },
    className: "min-h-80 pb-16",
    onChange: () => change(),
  });
  const [bubbleOptions] = useState(() => ({
    // A phone shows its own menu above the words.
    placement: typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches ? ("bottom" as const) : ("top" as const),
    offset: 8,
    shift: { padding: 8 },
    onHide: () => setLinkOpen(false),
  }));
  const { status, error, change, saveNow } = useAutoSave<Article>(() => {
    const body = editor ? getContent(editor) : article?.body;
    return { title: title.trim(), subtitle: subtitle.trim(), body: body && !isEmptyRichText(body) ? body : undefined };
  }, onSave);

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "F10" && event.altKey) {
      event.preventDefault();
      const bar = own.current?.querySelector<HTMLElement>("[data-format-bar] button");
      const insert = own.current?.querySelector<HTMLElement>("[data-insert-menu]");
      (editor?.state.selection.empty ? insert : bar)?.focus();
    }
    if (event.key.toLowerCase() === "s" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      void saveNow();
    }
  }

  return (
    <div
      ref={own}
      onKeyDown={onKeyDown}
      onBlur={(event) => {
        // Someone who goes to another button wants it saved now.
        if (!event.currentTarget.contains(event.relatedTarget)) void saveNow();
      }}
    >
      <div className="sticky top-12 z-20 -mx-1 flex min-h-10 flex-wrap items-center justify-between gap-x-4 bg-background px-1 text-xs text-muted-foreground">
        <div className="flex min-w-0 items-center gap-2">
          <p role="status" className={cn(status === "failed" && "text-destructive")}>
            {SAVE_TEXT[status]}
            {status === "failed" && error && `. ${error}`}
          </p>
          {status === "failed" && <Button variant="outline" size="xs" onClick={() => void saveNow()}>Try again</Button>}
        </div>
        {editor && <Numbers editor={editor} />}
      </div>
      <div className="mx-auto max-w-[68ch] pt-4 md:px-11 lg:px-0">
        <TitleLine
          aria-label="Title"
          placeholder="Title"
          value={title}
          onChange={(text) => {
            setTitle(text);
            change();
          }}
          onEnter={() => (hasSubtitle ? subtitleLine.current?.focus() : editor?.commands.focus("start"))}
          className="text-3xl font-semibold tracking-tight md:text-4xl"
        />
        {hasSubtitle && (
          <TitleLine
            ref={subtitleLine}
            aria-label="Subtitle"
            placeholder="Subtitle, if it needs one"
            value={subtitle}
            onChange={(text) => {
              setSubtitle(text);
              change();
            }}
            onEnter={() => editor?.commands.focus("start")}
            className="mt-2 text-lg text-muted-foreground"
          />
        )}
        <div className="relative mt-6">
          {editor ? (
            <>
              <EditorContent editor={editor} />
              <InsertMenu editor={editor} onPictures={onImageUpload && addPictures} />
              <BubbleMenu
                editor={editor}
                shouldShow={hasWordsSelected}
                options={bubbleOptions}
                className="z-30 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md"
              >
                <FormatBar editor={editor} formats={FORMATS} isLinkOpen={isLinkOpen} onLinkOpenChange={setLinkOpen} />
              </BubbleMenu>
            </>
          ) : (
            <div className="min-h-80">{article?.body && <RichText content={article.body} />}</div>
          )}
        </div>
      </div>
    </div>
  );
}

function Numbers({ editor }: { editor: Editor }) {
  const doc = useDeferredValue(useEditorState({ editor, selector: ({ editor: current }) => current.state.doc, equalityFn: Object.is }));
  const words = useMemo(() => countWords(doc.textBetween(0, doc.content.size, " ")), [doc]);
  const pending = useEditorState({ editor, selector: ({ editor: current }) => countPending(current) });
  return (
    <p className="tabular-nums">
      {pending > 0 && <span className="text-warning">{pending === 1 ? "1 picture is" : `${pending} pictures are`} not saved yet. </span>}
      {words === 1 ? "1 word" : `${words} words`}, {getReadingMinutes(words)} min read
    </p>
  );
}
