import { z } from "zod";
import { getPlainText, isEmptyRichText, isSafeLink, type RichTextContent, type RichTextMark, type RichTextNode } from "@/lib/rich-text";

type Kind = RichTextNode["type"] | "doc";

const lines: Kind[] = ["text", "hardBreak"];
const blocks: Kind[] = ["paragraph", "heading", "bulletList", "orderedList", "blockquote", "codeBlock", "horizontalRule", "image"];

/** What may be inside what. Anything else is refused, because the editor could not open it again. */
export const RICH_TEXT_PARTS: Record<Kind, Kind[]> = {
  doc: blocks,
  paragraph: lines,
  heading: lines,
  codeBlock: ["text"],
  blockquote: blocks,
  bulletList: ["listItem"],
  orderedList: ["listItem"],
  listItem: blocks,
  text: [],
  hardBreak: [],
  horizontalRule: [],
  image: [],
};
export const RICH_TEXT_MARKS: RichTextMark["type"][] = ["bold", "italic", "strike", "code", "link"];

const NEVER_EMPTY: Kind[] = ["doc", "blockquote", "bulletList", "orderedList", "listItem"];
/** Far more than anyone writes, and few enough that no text can make the server run out of stack. */
const MAX_DEPTH = 20;

type Raw = Record<string, unknown>;
const isObject = (value: unknown): value is Raw => typeof value === "object" && value !== null && !Array.isArray(value);
const refuse = (what: string): never => {
  throw new TypeError(what);
};

function readMark(value: unknown): RichTextMark {
  if (!isObject(value) || !RICH_TEXT_MARKS.includes(value.type as RichTextMark["type"])) return refuse("mark");
  if (value.type !== "link") return { type: value.type as "bold" };
  const href = isObject(value.attrs) ? value.attrs.href : undefined;
  return typeof href === "string" && isSafeLink(href) ? { type: "link", attrs: { href } } : refuse("link");
}

function readNode(value: unknown, parent: Kind, isPicture: (src: string) => boolean, depth: number): RichTextNode {
  if (!isObject(value) || depth > MAX_DEPTH) return refuse("depth");
  const type = value.type as RichTextNode["type"];
  if (!RICH_TEXT_PARTS[parent].includes(type)) return refuse("part");
  const attrs = isObject(value.attrs) ? value.attrs : {};

  if (type === "text") {
    if (typeof value.text !== "string" || value.text === "") return refuse("text");
    const marks = parent !== "codeBlock" && Array.isArray(value.marks) ? value.marks.map(readMark) : [];
    return { type, text: value.text, ...(marks.length > 0 && { marks }) };
  }
  if (type === "hardBreak" || type === "horizontalRule") return { type };
  if (type === "image") {
    const { src, alt } = attrs;
    if (typeof src !== "string" || !isPicture(src)) return refuse("picture");
    return { type, attrs: { src, alt: typeof alt === "string" ? alt.slice(0, 500) : "" } };
  }

  const content = readNodes(value.content, type, isPicture, depth);
  if (type === "listItem" && content[0].type !== "paragraph") return refuse("list");
  const inside = content.length > 0 ? { content } : {};
  if (type === "heading") return { type, attrs: { level: attrs.level === 3 ? 3 : 2 }, ...inside };
  if (type === "orderedList") return { type, attrs: { start: Number.isSafeInteger(attrs.start) ? Number(attrs.start) : 1 }, ...inside };
  return { type, ...inside };
}

function readNodes(value: unknown, parent: Kind, isPicture: (src: string) => boolean, depth: number): RichTextNode[] {
  const content = Array.isArray(value) ? value : [];
  if (content.length === 0 && NEVER_EMPTY.includes(parent)) return refuse("empty");
  return content.map((node) => readNode(node, parent, isPicture, depth + 1));
}

/** Copies only what is known, and throws for a part that is not. */
export function readRichText(value: unknown, isPicture: (src: string) => boolean): RichTextContent {
  if (!isObject(value) || value.type !== "doc") return refuse("doc");
  return { type: "doc", content: readNodes(value.content, "doc", isPicture, 0) };
}

interface RichTextRules {
  /** Letters, without the formatting. */
  max?: number;
  /** Shown when nothing is written. For a field that may stay empty use `.optional()`. */
  message?: string;
  /**
   * Where pictures may come from: `"/files/"` on this site, or the address of the
   * storage with a slash at the end. Without it the text may have no pictures.
   */
  pictures?: readonly string[];
}

/**
 * For text of `RichTextField` and `ArticleEditor` in a schema, as `z.string()` is
 * for plain text. Gives the content to save in a `Json` column.
 */
export function richText({ max = 50_000, message = "Write something first", pictures = [] }: RichTextRules = {}) {
  // A form sends text, a server action the content itself.
  const input = z.union([z.string(), z.custom<RichTextContent>(isObject)], message);
  return input.transform((value, context): RichTextContent => {
    const fail = (text: string) => {
      context.addIssue({ code: "custom", message: text });
      return z.NEVER;
    };
    if (value === "") return fail(message);
    let content: RichTextContent;
    try {
      content = readRichText(typeof value === "string" ? JSON.parse(value) : value, (src) =>
        // "/\" and "//" look like this site and are another one. ".." leaves the folder.
        !/^\/[\\/]|\.\./.test(src) && pictures.some((start) => src.startsWith(start))
      );
    } catch {
      return fail("Something in this text cannot be saved. Remove what you pasted last and try again");
    }
    if (isEmptyRichText(content)) return fail(message);
    if (getPlainText(content).length > max) return fail(`Use at most ${max.toLocaleString("en")} characters`);
    return content;
  });
}
