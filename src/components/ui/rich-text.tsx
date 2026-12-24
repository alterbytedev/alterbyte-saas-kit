import { Fragment, type ReactNode } from "react";
import Image from "next/image";
import { isEmptyRichText, isSafeLink, type RichTextContent, type RichTextMark, type RichTextNode } from "@/lib/rich-text";
import { cn } from "@/lib/utils";
import { Prose } from "./prose";

/** On top of `Prose`. The editor uses the same, so writing looks like reading. */
export const richTextClass =
  "[&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-code [&_pre]:p-4 [&_pre]:font-mono [&_pre]:text-xs/6 [&_pre]:text-code-foreground sm:[&_pre]:text-sm/6 [&_:not(pre)>code]:rounded [&_:not(pre)>code]:border [&_:not(pre)>code]:border-border [&_:not(pre)>code]:bg-muted [&_:not(pre)>code]:px-1 [&_:not(pre)>code]:font-mono [&_:not(pre)>code]:text-[0.875em] [&_li>*+*]:mt-2 [&_blockquote>*+*]:mt-2 [&_img]:max-w-full";

/** The size of the text in a form, for a description on a screen with other things. */
export const smallRichTextClass = "text-base/6 md:text-sm/6 [&>*+*]:mt-2 [&>*+h2]:mt-4 [&>*+h3]:mt-3 [&_h2]:text-base";

const wrap: Record<Exclude<RichTextMark["type"], "link">, (text: ReactNode) => ReactNode> = {
  bold: (text) => <strong>{text}</strong>,
  italic: (text) => <em>{text}</em>,
  strike: (text) => <s>{text}</s>,
  code: (text) => <code>{text}</code>,
};

function addMark(text: ReactNode, mark: RichTextMark): ReactNode {
  if (mark.type !== "link") return wrap[mark.type](text);
  // Checked before saving too. Again here, for text that got into the database another way.
  if (!isSafeLink(mark.attrs.href)) return text;
  return <a href={mark.attrs.href} target="_blank" rel="noopener noreferrer nofollow">{text}</a>;
}

function show(node: RichTextNode): ReactNode {
  const inside = "content" in node && node.content?.map((child, index) => <Fragment key={index}>{show(child)}</Fragment>);
  switch (node.type) {
    case "text":
      return node.marks?.reduceRight<ReactNode>(addMark, node.text) ?? node.text;
    case "paragraph":
      // An empty line that someone left between two paragraphs keeps its height.
      return <p>{inside || <br />}</p>;
    case "heading":
      return node.attrs.level === 3 ? <h3>{inside}</h3> : <h2>{inside}</h2>;
    case "bulletList":
      return <ul>{inside}</ul>;
    case "orderedList":
      return <ol start={node.attrs.start}>{inside}</ol>;
    case "listItem":
      return <li>{inside}</li>;
    case "blockquote":
      return <blockquote>{inside}</blockquote>;
    case "codeBlock":
      return <pre tabIndex={0}><code>{inside}</code></pre>;
    case "horizontalRule":
      return <hr />;
    case "hardBreak":
      return <br />;
    case "image":
      // `unoptimized`: the size is not known, and each address of a storage would need a setting.
      return <figure><Image src={node.attrs.src} alt={node.attrs.alt} width={0} height={0} unoptimized className="h-auto w-auto" /></figure>;
  }
}

interface RichTextProps {
  content: RichTextContent;
  /** `sm` for a description between other things, `default` for an article. */
  size?: "default" | "sm";
  className?: string;
}

/** Shows what `RichTextField` or `ArticleEditor` saved. Loads nothing of the editor. */
export function RichText({ content, size = "default", className }: RichTextProps) {
  if (isEmptyRichText(content)) return null;
  return (
    <Prose className={cn("max-w-none", richTextClass, size === "sm" && smallRichTextClass, className)}>
      {content.content.map((node, index) => <Fragment key={index}>{show(node)}</Fragment>)}
    </Prose>
  );
}
