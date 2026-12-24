import { useEffect, useState } from "react";
import type { Editor } from "@tiptap/core";
import type { EditorView } from "@tiptap/pm/view";
import { useEditor } from "@tiptap/react";
import { toast } from "sonner";
import type { RichTextContent } from "@/lib/rich-text";
import { cn } from "@/lib/utils";
import { proseClass } from "../prose";
import { richTextClass } from "../rich-text";
import { PENDING_PICTURE } from "./content";
import { getTextExtensions } from "./extensions";
import { cleanPastedHtml, hasWords, readPastedText } from "./paste";
import { PictureLoader, type PictureHandlers } from "./picture-loader";
import { getPictureExtensions } from "./pictures";

interface Options {
  content?: RichTextContent;
  placeholder: string;
  /** Leave out for text without pictures. */
  pictures?: PictureHandlers;
  isDisabled?: boolean;
  /** Of the element people write in. */
  attributes: Record<string, string>;
  className?: string;
  onChange: (editor: Editor) => void;
}

const isPicture = (file: File) => file.type.startsWith("image/");

/** The editor below `RichTextField` and `ArticleEditor`: same formatting, same pasting, own look. */
export function useRichTextEditor({ content, placeholder, pictures, isDisabled = false, attributes, className, onChange }: Options) {
  const [loader] = useState(() => new PictureLoader());
  const [isLinkOpen, setLinkOpen] = useState(false);

  useEffect(() => {
    loader.setHandlers(pictures ?? {});
  }, [loader, pictures]);
  useEffect(() => () => loader.stop(), [loader]);

  function addPictures(files: File[], view: EditorView, position?: number) {
    loader.startPaste();
    const nodes = files.map((file) => view.state.schema.nodes[PENDING_PICTURE].create({ id: loader.add(file) }));
    const { $from, from, to } = view.state.selection;
    const isEmptyLine = position === undefined && $from.depth > 0 && $from.parent.content.size === 0 && $from.parent.type.name === "paragraph";
    const transaction = view.state.tr;
    if (isEmptyLine && $from.depth === 1) transaction.replaceWith($from.before(), $from.after(), nodes);
    else if (position !== undefined) transaction.insert(position, nodes);
    else transaction.deleteRange(from, to).insert(transaction.mapping.map($from.after(1)), nodes);
    view.dispatch(transaction.scrollIntoView());
  }

  /** Takes over when there is only a picture. Text with pictures goes through `transformPastedHTML`. */
  function takeFiles(view: EditorView, data: DataTransfer | null, position?: number): boolean {
    loader.startPaste();
    const files = [...(data?.files ?? [])].filter(isPicture);
    // Word and Excel add a picture of the whole selection to the text.
    if (files.length === 0 || hasWords(data?.getData("text/html") ?? "")) return false;
    if (pictures?.onImageUpload) addPictures(files, view, position);
    else toast.info("Pictures cannot be added here");
    return true;
  }

  function takePicture(address: string): string {
    let isInText = loader.isKnown(address);
    editor?.state.doc.descendants((node) => {
      if (node.type.name === "image" && node.attrs.src === address) isInText = true;
    });
    return isInText ? loader.addKnown(address) : loader.add(address);
  }

  const editor: Editor | null = useEditor({
    // Next.js draws the page on the server first, where there is no editor.
    immediatelyRender: false,
    editable: !isDisabled,
    content,
    extensions: [...getTextExtensions(placeholder), ...(pictures ? getPictureExtensions(loader) : [])],
    onUpdate: ({ editor: current }) => onChange(current),
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-multiline": "true",
        ...(isDisabled && { "aria-disabled": "true" }),
        ...attributes,
        class: cn(
          proseClass,
          richTextClass,
          "max-w-none outline-none [&_.is-editor-empty:first-child]:before:pointer-events-none [&_.is-editor-empty:first-child]:before:float-left [&_.is-editor-empty:first-child]:before:h-0 [&_.is-editor-empty:first-child]:before:text-muted-foreground [&_.is-editor-empty:first-child]:before:content-[attr(data-placeholder)]",
          className
        ),
      },
      handleKeyDown: (_view, event) => {
        if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey) || event.shiftKey || event.altKey) return false;
        setLinkOpen(true);
        return true;
      },
      handlePaste: (view, event) => takeFiles(view, event.clipboardData),
      handleDrop: (view, event, _slice, moved) => {
        if (moved) return false;
        const place = view.posAtCoords({ left: event.clientX, top: event.clientY });
        if (!place) return false;
        const $place = view.state.doc.resolve(place.pos);
        return takeFiles(view, event.dataTransfer, $place.depth > 0 ? $place.after(1) : place.pos);
      },
      transformPastedHTML: (html) => {
        if (!pictures && /<img\b/i.test(html) && hasWords(html)) toast.info("The text was pasted without its pictures");
        return cleanPastedHtml(html, pictures ? takePicture : undefined);
      },
      clipboardTextParser: (text, _context, isPlain, view) => readPastedText(text, view.state.schema, isPlain),
    },
  });

  // Changed options keep the old value of this one.
  useEffect(() => editor?.setEditable(!isDisabled, false), [editor, isDisabled]);

  return {
    editor,
    isLinkOpen,
    setLinkOpen,
    addPictures: (files: File[]) => editor && addPictures(files.filter(isPicture), editor.view),
  };
}
