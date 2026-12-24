/**
 * Text with headings, lists, links and pictures, as `RichTextField` and
 * `ArticleEditor` make it and `RichText` shows it. This is everything it can
 * hold: a new kind also goes into `src/lib/validation/rich-text.ts`, `RichText`
 * and the extensions of the editor. A test checks that the three agree.
 */
export type RichTextMark = { type: "bold" | "italic" | "strike" | "code" } | { type: "link"; attrs: { href: string } };

export type RichTextNode =
  | { type: "text"; text: string; marks?: RichTextMark[] }
  | { type: "hardBreak" | "horizontalRule" }
  | { type: "image"; attrs: { src: string; alt: string } }
  | { type: "heading"; attrs: { level: 2 | 3 }; content?: RichTextNode[] }
  | { type: "orderedList"; attrs: { start: number }; content?: RichTextNode[] }
  | { type: "paragraph" | "blockquote" | "bulletList" | "listItem" | "codeBlock"; content?: RichTextNode[] };

export interface RichTextContent {
  type: "doc";
  content: RichTextNode[];
}

/** Other links can run a script (`javascript:`) or open something on the computer (`file:`). */
export const isSafeLink = (href: string) => /^(https?:\/\/[^\s/]|mailto:[^\s])/i.test(href) && URL.canParse(href);

const isInline = (node: RichTextNode | undefined) => node?.type === "text" || node?.type === "hardBreak";

function readText(nodes: RichTextNode[]): string {
  return nodes
    .map((node) => {
      if (node.type === "text") return node.text;
      if (node.type === "hardBreak") return "\n";
      return "content" in node && node.content ? readText(node.content) : "";
    })
    .join(isInline(nodes[0]) ? "" : "\n");
}

/** Only the words, one line per block. For a search column, a preview or an email. */
export function getPlainText(content: RichTextContent): string {
  return readText(content.content).trim();
}

/** Nothing to read: no words, pictures or lines. An editor always has at least one empty paragraph. */
export function isEmptyRichText(content: RichTextContent): boolean {
  const hasPart = (nodes: RichTextNode[]): boolean =>
    nodes.some((node) => node.type === "image" || node.type === "horizontalRule" || ("content" in node && hasPart(node.content ?? [])));
  return getPlainText(content) === "" && !hasPart(content.content);
}

/** Also right for languages without spaces between words. */
export function countWords(text: string): number {
  const segmenter = new Intl.Segmenter(undefined, { granularity: "word" });
  let words = 0;
  for (const { isWordLike } of segmenter.segment(text)) if (isWordLike) words++;
  return words;
}

/** At a calm 230 words a minute, and never less than one. */
export const getReadingMinutes = (words: number) => Math.max(1, Math.round(words / 230));
