import type { Editor, JSONContent } from "@tiptap/core";
import type { RichTextContent } from "@/lib/rich-text";
import { readRichText } from "@/lib/validation/rich-text";

/** The node of a picture that is still on its way. Only in the editor, never saved. */
export const PENDING_PICTURE = "pendingPicture";

function withoutPending(nodes: JSONContent[]): JSONContent[] {
  return nodes.flatMap((node) => {
    if (node.type === PENDING_PICTURE) return [];
    if (!node.content) return [node];
    const content = withoutPending(node.content);
    // A quote that only held the picture.
    return content.length === 0 ? [] : [{ ...node, content }];
  });
}

const isEmptyLine = (node: JSONContent | undefined) => node?.type === "paragraph" && !node.content;

/** What can be saved: without pictures that are not in yet, and without the empty line the editor keeps at the end. */
export function getContent(editor: Editor): RichTextContent {
  const content = withoutPending(editor.getJSON().content ?? []);
  while (content.length > 1 && isEmptyLine(content.at(-1))) content.pop();
  return readRichText({ type: "doc", content: content.length > 0 ? content : [{ type: "paragraph" }] }, () => true);
}

export function countPending(editor: Editor): number {
  let count = 0;
  editor.state.doc.descendants((node) => {
    if (node.type.name === PENDING_PICTURE) count++;
  });
  return count;
}
