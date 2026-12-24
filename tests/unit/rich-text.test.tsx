import { getSchema } from "@tiptap/core";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { PENDING_PICTURE } from "@/components/ui/editor/content";
import { getTextExtensions } from "@/components/ui/editor/extensions";
import { PictureLoader } from "@/components/ui/editor/picture-loader";
import { getPictureExtensions } from "@/components/ui/editor/pictures";
import { RichText } from "@/components/ui/rich-text";
import { parseForm } from "@/lib/forms";
import { countWords, getPlainText, getReadingMinutes, isEmptyRichText, type RichTextContent, type RichTextNode } from "@/lib/rich-text";
import { RICH_TEXT_MARKS, RICH_TEXT_PARTS, richText } from "@/lib/validation/rich-text";

const text = (words: string, ...marks: unknown[]) => ({ type: "text", text: words, ...(marks.length > 0 && { marks }) });
const paragraph = (...content: unknown[]) => ({ type: "paragraph", content });
const doc = (...content: unknown[]) => ({ type: "doc", content }) as RichTextContent;
const link = (href: string) => ({ type: "link", attrs: { href } });
const picture = (src: string) => ({ type: "image", attrs: { src, alt: "A" } });
const storage = { pictures: ["https://files.company.com/", "/files/"] };

const everything = doc(
  { type: "heading", attrs: { level: 2 }, content: [text("Title")] },
  { type: "heading", attrs: { level: 3 }, content: [text("Small")] },
  paragraph(text("a", { type: "bold" }, { type: "italic" }), text("b", { type: "strike" }), { type: "hardBreak" }, text("c", { type: "code" }), text("d", link("https://a.com/?x=1&y=2"))),
  { type: "bulletList", content: [{ type: "listItem", content: [paragraph(text("one")), { type: "orderedList", attrs: { start: 3 }, content: [{ type: "listItem", content: [paragraph(text("two"))] }] }] }] },
  { type: "blockquote", content: [paragraph(text("said"))] },
  { type: "codeBlock", content: [text("let a;\nlet b;")] },
  { type: "horizontalRule" },
  picture("https://files.company.com/a.png")
);

describe("richText()", () => {
  const passes = (value: unknown, rules = {}) => richText(rules).safeParse(value).success;

  it("knows the same parts as the editor", () => {
    const schema = getSchema([...getTextExtensions(""), ...getPictureExtensions(new PictureLoader())]);
    expect(Object.keys(schema.nodes).filter((name) => name !== PENDING_PICTURE).sort()).toEqual(Object.keys(RICH_TEXT_PARTS).sort());
    expect(Object.keys(schema.marks).sort()).toEqual([...RICH_TEXT_MARKS].sort());
    // And the editor can open everything that is let through.
    expect(() => schema.nodeFromJSON(everything).check()).not.toThrow();
  });

  it("keeps every kind of formatting, and nothing it does not know", () => {
    expect(richText(storage).parse(JSON.stringify(everything))).toEqual(everything);
    const extra = doc({ ...paragraph(text("a", { type: "link", attrs: { href: "https://a.com", onclick: "x", class: "y" } })), attrs: { style: "z" }, more: 1 });
    expect(richText().parse(extra)).toEqual(doc(paragraph(text("a", link("https://a.com")))));
  });

  it.each([
    ["a script", doc({ type: "script", content: [text("x")] })],
    ["a picture on its way", doc(paragraph(text("x")), { type: PENDING_PICTURE, attrs: { id: "1" } })],
    ["a link that runs code", doc(paragraph(text("x", link("javascript:alert(1)"))))],
    ["the same with a line break in it", doc(paragraph(text("x", link("java\nscript:alert(1)"))))],
    ["a link to a file", doc(paragraph(text("x", link("file:///etc/passwd"))))],
    ["a list without items", doc({ type: "bulletList" })],
    ["text outside a paragraph", doc(text("x"))],
    ["something else", { type: "paragraph" }],
    ["broken text", "{"],
    ["a number", 3],
  ])("refuses %s", (_name, value) => {
    expect(passes(value, storage)).toBe(false);
  });

  it("refuses endless nesting without falling over", () => {
    let node: unknown = paragraph(text("x"));
    for (let depth = 0; depth < 5000; depth++) node = { type: "blockquote", content: [node] };
    expect(passes(doc(node))).toBe(false);
  });

  it("only takes pictures from the storage", () => {
    const allowed = (src: string, rules: object = storage) => passes(doc(picture(src)), rules);
    expect(["https://files.company.com/a.png", "/files/a.png"].map((src) => allowed(src))).toEqual([true, true]);
    for (const src of ["https://evil.com/a.png", "https://files.company.com.evil.com/a", "//evil.com/a", "blob:http://x/1", "data:image/png;base64,AA", "/files/../api/x"]) {
      expect(allowed(src), src).toBe(false);
    }
    expect(allowed("//evil.com/a", { pictures: ["/"] })).toBe(false);
    expect(allowed("/files/a.png", {})).toBe(false);
  });

  it("treats empty lines as nothing, and counts letters without formatting", () => {
    const message = "Write a description";
    const schema = z.object({ body: richText({ max: 5, message }) });
    const parse = (body: string, from: z.ZodObject = schema) => {
      const form = new FormData();
      form.set("body", body);
      return parseForm(from, form);
    };
    for (const empty of ["", JSON.stringify(doc({ type: "paragraph" }, paragraph(text("  "))))]) {
      expect(parse(empty)).toMatchObject({ fieldErrors: { body: message } });
    }
    expect(parseForm(schema, new FormData())).toMatchObject({ fieldErrors: { body: message } });
    expect(parse(JSON.stringify(doc(paragraph(text("12345", { type: "bold" })))))).toMatchObject({ success: true });
    expect(parse(JSON.stringify(doc(paragraph(text("123456")))))).toMatchObject({ fieldErrors: { body: "Use at most 5 characters" } });
    expect(parse("", z.object({ body: richText().optional() }))).toEqual({ success: true, data: { body: undefined } });
  });
});

describe("RichText", () => {
  const show = (content: RichTextContent) => renderToStaticMarkup(<RichText content={content} />).replace(/^<div[^>]*>|<\/div>$/g, "");

  it("shows every part", () => {
    expect(show(everything)).toMatchInlineSnapshot(`
      "<h2>Title</h2><h3>Small</h3><p><strong><em>a</em></strong><s>b</s><br/><code>c</code><a href="https://a.com/?x=1&amp;y=2" target="_blank" rel="noopener noreferrer nofollow">d</a></p><ul><li><p>one</p><ol start="3"><li><p>two</p></li></ol></li></ul><blockquote><p>said</p></blockquote><pre tabindex="0"><code>let a;
      let b;</code></pre><hr/><figure><img alt="A" loading="lazy" width="0" height="0" decoding="async" data-nimg="1" class="h-auto w-auto" style="color:transparent" src="https://files.company.com/a.png"/></figure>"
    `);
  });

  it("shows code as text, and drops a bad link that got into the database", () => {
    const html = show(doc(paragraph(text("<script>alert(1)</script>"), text("x", link("javascript:alert(1)")))));
    expect(html).toBe("<p>&lt;script&gt;alert(1)&lt;/script&gt;x</p>");
  });

  it("shows nothing for an empty text", () => {
    expect(renderToStaticMarkup(<RichText content={doc({ type: "paragraph" })} />)).toBe("");
  });
});

describe("helpers", () => {
  it("reads only the words", () => {
    expect(getPlainText(everything)).toBe("Title\nSmall\nab\ncd\none\ntwo\nsaid\nlet a;\nlet b;");
    expect(isEmptyRichText(doc(picture("/files/a.png")))).toBe(false);
    expect(isEmptyRichText(doc({ type: "horizontalRule" } as RichTextNode))).toBe(false);
  });

  it("counts words, also without spaces between them", () => {
    expect(countWords("It's 7 o'clock - now.")).toBe(4);
    expect(countWords("今日は天気がいい")).toBeGreaterThan(3);
    expect([0, 100, 460].map(getReadingMinutes)).toEqual([1, 1, 2]);
  });
});
