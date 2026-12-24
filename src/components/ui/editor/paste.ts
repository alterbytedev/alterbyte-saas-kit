import { Fragment, Slice, type Node, type Schema } from "@tiptap/pm/model";
import { isSafeLink } from "@/lib/rich-text";
import { restoreWordLists } from "./word-lists";

/** Gets the address of a picture in pasted text and gives back its id in the editor. */
export type TakePicture = (address: string, alt: string) => string;

const BLOCKS = "p, div, h1, h2, h3, h4, h5, h6, ul, ol, table, blockquote, pre, section, article, figure, hr";

function unwrap(element: Element) {
  element.replaceWith(...element.childNodes);
}

function rename(element: Element, tag: string) {
  const renamed = document.createElement(tag);
  renamed.append(...element.childNodes);
  element.replaceWith(renamed);
}

/** Cuts the paragraph in two around a picture, and leaves no empty half behind. */
function takeOutOfLine(place: Element) {
  const line = place.closest("p, h2, h3");
  if (!line) return;
  const range = document.createRange();
  range.setStartAfter(place);
  range.setEndAfter(line.lastChild!);
  const rest = line.cloneNode() as Element;
  rest.append(range.extractContents());
  line.after(place, rest);
  for (const half of [line, rest]) {
    if (half.textContent.trim() === "" && !half.querySelector("img, [data-pending-picture]")) half.remove();
  }
}

/** The largest picture of `srcset`: "a.jpg 1x, b.jpg 2x". */
function getLargest(srcset: string | null): string | undefined {
  return srcset
    ?.split(/,\s+/)
    .map((part) => part.trim().split(/\s+/))
    .sort((a, b) => parseFloat(b[1] ?? "0") - parseFloat(a[1] ?? "0"))[0]?.[0];
}

function getAddress(image: HTMLImageElement): string {
  const src = image.getAttribute("src") ?? "";
  // Pages that load pictures late put something tiny in `src` until then.
  const isStandIn = src === "" || /^data:image\/(gif|svg)/i.test(src);
  const real = isStandIn && (image.dataset.src ?? image.dataset.original ?? getLargest(image.dataset.srcset ?? image.getAttribute("srcset")));
  return real || src;
}

function takePictures(body: HTMLElement, takePicture: TakePicture | undefined) {
  for (const image of body.querySelectorAll("img")) {
    const alt = image.getAttribute("alt") ?? "";
    const isTiny = [image.getAttribute("width"), image.getAttribute("height")].some((size) => size !== null && parseFloat(size) <= 2);
    if (/^\p{Extended_Pictographic}/u.test(alt) && alt.length < 12) image.replaceWith(alt);
    // One dot that counts visitors, not a picture.
    else if (isTiny || !takePicture) image.remove();
    else {
      const place = document.createElement("div");
      place.dataset.pendingPicture = takePicture(getAddress(image), alt);
      place.dataset.alt = alt;
      image.replaceWith(place);
      takeOutOfLine(place);
    }
  }
}

/** There are no tables in the text. One row becomes one line, and a table that only places things disappears. */
function flattenTables(body: HTMLElement) {
  // The inner ones first.
  for (const table of [...body.querySelectorAll("table")].reverse()) {
    const isForLayout = table.querySelector("img, div[data-pending-picture], ul, ol, h1, h2, h3, table, td p + p") !== null;
    const parts = [...table.rows].flatMap((row) => {
      if (isForLayout) {
        return [...row.cells].map((cell) => {
          const part = document.createElement("div");
          part.append(...cell.childNodes);
          return part;
        });
      }
      const line = document.createElement("p");
      [...row.cells].forEach((cell, index) => {
        cell.querySelectorAll("p, div").forEach(unwrap);
        line.append(...(index > 0 ? [" | "] : []), ...cell.childNodes);
      });
      return [line];
    });
    table.replaceWith(...parts);
  }
}

/**
 * Prepares HTML from Word, Google Docs or a website, before the editor picks what
 * it knows. Only repairs what would be lost or wrong; fonts and colours are not
 * known to the editor, so they go by themselves.
 */
export function cleanPastedHtml(html: string, takePicture?: TakePicture): string {
  // Scripts in it do not run and pictures are not loaded.
  const { body } = new DOMParser().parseFromString(html, "text/html");

  body.querySelectorAll("script, style, noscript, template, svg, video, audio, iframe, object, canvas, button, input, select, textarea").forEach((element) => element.remove());
  body.querySelectorAll<HTMLElement>("[style*='display']").forEach((element) => element.style.display === "none" && element.remove());
  restoreWordLists(body);

  // Google Docs puts everything in a bold element that says it is not bold.
  body.querySelectorAll<HTMLElement>("b, strong").forEach((element) => {
    if (/^(normal|[1-4]00)$/.test(element.style.fontWeight)) unwrap(element);
  });
  body.querySelectorAll("h1").forEach((heading) => rename(heading, "h2"));
  body.querySelectorAll("h4, h5, h6").forEach((heading) => rename(heading, "h3"));
  body.querySelectorAll("a").forEach((link) => {
    if (!isSafeLink(link.getAttribute("href") ?? "")) unwrap(link);
  });
  // An empty line between two paragraphs, which have their own space here.
  body.querySelectorAll("br").forEach((line) => {
    if (line.previousElementSibling?.matches(BLOCKS) || (line.nextElementSibling?.matches(BLOCKS) && !line.previousSibling)) line.remove();
  });

  takePictures(body, takePicture);
  flattenTables(body);
  return body.innerHTML;
}

/** Whether there is more in it than one picture, as "Copy image" gives. */
export function hasWords(html: string): boolean {
  const { body } = new DOMParser().parseFromString(html, "text/html");
  body.querySelectorAll("style, script").forEach((element) => element.remove());
  return body.textContent.trim() !== "" || body.querySelectorAll("img").length > 1;
}

const BULLET = /^\s*[-*•]\s+(?=\S)/;
const NUMBER = /^\s*(\d{1,3})[.)]\s+(?=\S)/;
const getKind = (line: string) => (BULLET.test(line) ? "bulletList" : NUMBER.test(line) ? "orderedList" : "paragraph");

/**
 * Text without formatting, such as from Notepad. An empty line starts a paragraph,
 * and lines with "-" or "1." become a list, unless `isPlain`.
 */
export function readPastedText(text: string, schema: Schema, isPlain: boolean): Slice {
  const { paragraph, hardBreak, listItem, orderedList } = schema.nodes;
  const lines = (content: string[]) =>
    paragraph.create(null, content.flatMap((line, index) => [...(index > 0 ? [hardBreak.create()] : []), ...(line ? [schema.text(line)] : [])]));

  const blocks = text.replace(/\r\n?/g, "\n").split(/\n\s*\n/);
  const nodes = blocks.filter((block) => blocks.length === 1 || block.trim() !== "").flatMap((block) => {
    const parts: Node[] = [];
    let group: string[] = [];
    let kind = "paragraph";
    const close = () => {
      if (group.length === 0) return;
      if (kind === "paragraph") parts.push(lines(group));
      else {
        const start = kind === "orderedList" ? Number(NUMBER.exec(group[0])?.[1]) : undefined;
        const items = group.map((line) => listItem.create(null, lines([line.replace(kind === "orderedList" ? NUMBER : BULLET, "")])));
        parts.push(schema.nodes[kind].create(kind === orderedList.name ? { start } : null, items));
      }
      group = [];
    };
    for (const line of block.replace(/^\n+|\n+$/g, "").split("\n")) {
      const next = isPlain ? "paragraph" : getKind(line);
      if (next !== kind) close();
      kind = next;
      group.push(line);
    }
    close();
    return parts;
  });

  // Open at a paragraph, so it joins the line with the cursor. A list stays a list.
  const isOpen = (node: Node | undefined) => (node?.type === paragraph ? 1 : 0);
  return new Slice(Fragment.from(nodes), isOpen(nodes[0]), isOpen(nodes.at(-1)));
}
