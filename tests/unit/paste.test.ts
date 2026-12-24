// @vitest-environment jsdom
import { getSchema } from "@tiptap/core";
import { DOMParser as EditorParser } from "@tiptap/pm/model";
import { describe, expect, it, vi } from "vitest";
import { getTextExtensions } from "@/components/ui/editor/extensions";
import { cleanPastedHtml, hasWords, readPastedText } from "@/components/ui/editor/paste";
import { PictureLoader } from "@/components/ui/editor/picture-loader";
import { getPictureExtensions } from "@/components/ui/editor/pictures";

const schema = getSchema([...getTextExtensions(""), ...getPictureExtensions(new PictureLoader())]);

interface Json { type: string; text?: string; attrs?: Record<string, unknown>; marks?: { type: string }[]; content?: Json[] }

/** One line per block, so a test reads like the page: "h2 Title", "- item", "[picture]". */
function draw(nodes: Json[] = [], start = ""): string[] {
  const words = (node: Json): string =>
    node.type === "hardBreak" ? "↵" : `${node.text}${(node.marks ?? []).map(({ type }) => `<${type}>`).join("")}`;
  return nodes.flatMap((node) => {
    if (node.type === "pendingPicture") return [`${start}[${node.attrs?.id}]`];
    if (node.type === "paragraph") return [`${start}${(node.content ?? []).map(words).join("")}`];
    if (node.type === "heading") return [`${start}h${node.attrs?.level} ${(node.content ?? []).map(words).join("")}`];
    if (node.type === "text") return [words(node)];
    if (node.type === "listItem") return draw(node.content, `${start}`);
    const sign = { bulletList: "- ", orderedList: "1. ", blockquote: "> ", codeBlock: "code " }[node.type] ?? node.type;
    return draw(node.content, start.replace(/\S/g, " ") + sign);
  });
}

function paste(html: string, takePicture: ((address: string, alt: string) => string) | null = (address) => address) {
  const element = document.createElement("div");
  element.innerHTML = cleanPastedHtml(html, takePicture ?? undefined);
  return draw((EditorParser.fromSchema(schema).parse(element).toJSON() as Json).content);
}

describe("pasting from Google Docs", () => {
  it("keeps headings, bold words, lists and pictures", () => {
    const html = `<meta charset='utf-8'><b style="font-weight:normal;" id="docs-internal-guid-1a2b"><h1 dir="ltr" style="line-height:1.38;"><span style="font-size:20pt;font-family:Arial;font-weight:400;">Plan</span></h1><br /><p dir="ltr"><span style="font-weight:400;">Bring </span><span style="font-weight:700;">everything</span><span style="font-style:italic;"> now</span></p><br><ul style="margin-top:0;"><li dir="ltr"><p dir="ltr" role="presentation"><span>One</span></p></li><ul><li dir="ltr"><p role="presentation"><span>Deeper</span></p></li></ul></ul><p dir="ltr"><span><span style="border:none;display:inline-block;"><img src="https://lh7-rt.googleusercontent.com/docsz/AD_4" width="602" height="339" /></span></span></p></b><br class="Apple-interchange-newline">`;
    const result = paste(html);
    expect(result.slice(0, 3)).toEqual(["h2 Plan", "Bring everything<bold> now<italic>", "- One"]);
    expect(result.join("\n")).toMatch(/- Deeper/);
    expect(result.filter((line) => line.startsWith("["))).toEqual(["[https://lh7-rt.googleusercontent.com/docsz/AD_4]"]);
    expect(result.join("").match(/<bold>/g)).toHaveLength(1);
  });
});

describe("pasting from Word", () => {
  const item = (level: number, mark: string, text: string) =>
    `<p class=MsoListParagraphCxSpMiddle style='margin-left:${level * 36}pt;mso-add-space:auto;text-indent:-18.0pt;mso-list:l0 level${level} lfo1'><![if !supportLists]><span style='font-family:Symbol;mso-fareast-font-family:Symbol'><span style='mso-list:Ignore'>${mark}<span style='font:7.0pt "Times New Roman"'>&nbsp;&nbsp;&nbsp; </span></span></span><![endif]>${text}<o:p></o:p></p>`;

  it("makes lists of its paragraphs", () => {
    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office"><head><style>p.MsoNormal {margin:0}</style></head><body lang=EN-US><!--StartFragment--><h1>Report<o:p></o:p></h1><p class=MsoNormal>Three <b style='mso-bidi-font-weight:normal'>things</b>:<o:p></o:p></p>${item(1, "·", "First")}${item(2, "o", "Inside")}${item(1, "·", "Second")}<p class=MsoNormal>Then:</p>${item(1, "1.", "Go")}${item(1, "2.", "Stop")}<!--EndFragment--></body></html>`;
    expect(paste(html)).toEqual(["h2 Report", "Three things<bold>:", "- First", "  - Inside", "- Second", "Then:", "1. Go", "1. Stop"]);
  });

  it("marks the place of a picture that stayed on the computer", () => {
    const html = `<p class=MsoNormal><!--[if gte vml 1]><v:shape><v:imagedata src="file:///C:/a/clip_image001.png"/></v:shape><![endif]--><![if !vml]><img width=300 height=200 src="file:///C:/a/clip_image002.png"><![endif]></p><p class=MsoNormal>After</p>`;
    expect(paste(html)).toEqual(["[file:///C:/a/clip_image002.png]", "After"]);
  });
});

describe("pasting from a website", () => {
  it("keeps each picture where it was, also in the middle of a paragraph, link or list", () => {
    const html = `<h4>News</h4><p style="color:red">Before<img src="https://a.com/1.jpg" alt="One">after</p><a href="https://a.com/x"><img src="https://a.com/2.jpg"></a><figure><picture><source srcset="x.webp"><img src="https://a.com/3.jpg"></picture><figcaption>A caption</figcaption></figure><ul><li>Item<img src="https://a.com/4.jpg"></li></ul>`;
    expect(paste(html).filter(Boolean)).toEqual([
      "h3 News", "Before", "[https://a.com/1.jpg]", "after", "[https://a.com/2.jpg]", "[https://a.com/3.jpg]", "A caption", "- Item", "- [https://a.com/4.jpg]",
    ]);
  });

  it("finds pictures that load late, and skips dots and signs that are not pictures", () => {
    const html = `<p>x</p><img src="data:image/gif;base64,R0lGOD" data-src="https://a.com/late.jpg"><img src="" srcset="https://a.com/s.jpg 400w, https://a.com/l.jpg 1200w"><img src="https://count.com/p.gif" width="1" height="1"><p>Nice <img alt="😀" src="https://a.com/smile.svg"></p>`;
    expect(paste(html).filter(Boolean)).toEqual(["x", "[https://a.com/late.jpg]", "[https://a.com/l.jpg]", "Nice 😀"]);
  });

  it("takes only safe links, and nothing that runs or is hidden", () => {
    const html = `<p onclick="x()"><a href="https://a.com">good</a> <a href="javascript:alert(1)">bad</a> <a href="/here">near</a><span style="display:none">secret</span></p><script>alert(1)</script><style>p{}</style><button>Share</button><iframe src="https://a.com"></iframe>`;
    expect(paste(html)).toEqual(["good<link> bad near"]);
  });

  it("writes a table as lines, and forgets one that only places things", () => {
    expect(paste("<table><tr><th>City</th><th>Rows</th></tr><tr><td><p>Rotterdam</p></td><td>12</td></tr></table>")).toEqual(["City | Rows", "Rotterdam | 12"]);
    expect(paste('<table><tr><td><h2>Hello</h2><img src="https://a.com/1.jpg"></td><td>World</td></tr></table>').filter(Boolean)).toEqual(["h2 Hello", "[https://a.com/1.jpg]", "World"]);
  });

  it("leaves pictures out where they are not allowed", () => {
    expect(paste('<p>Text<img src="https://a.com/1.jpg"></p>', null)).toEqual(["Text"]);
  });

  it("knows a copied picture from copied text", () => {
    expect(hasWords('<meta charset="utf-8"><img src="https://a.com/1.jpg">')).toBe(false);
    expect(hasWords("")).toBe(false);
    expect(hasWords('<style>p{}</style><p>Text</p><img src="x">')).toBe(true);
  });
});

describe("pasting from Notepad", () => {
  const read = (text: string, isPlain = false) => draw((readPastedText(text, schema, isPlain).content.toJSON() ?? []) as Json[]);
  const note = "Shopping\r\nfor Saturday\r\n\r\n- Bread\r\n- Milk\r\n\r\n3. Pay\r\n4. Leave\r\nDone <b>";

  it("keeps lines and paragraphs, and sees lists", () => {
    expect(read(note)).toEqual(["Shopping↵for Saturday", "- Bread", "- Milk", "1. Pay", "1. Leave", "Done <b>"]);
    expect(readPastedText(note, schema, false).content.child(2).attrs.start).toBe(3);
  });

  it("changes nothing with Ctrl+Shift+V", () => {
    expect(read(note, true)).toEqual(["Shopping↵for Saturday", "- Bread↵- Milk", "3. Pay↵4. Leave↵Done <b>"]);
  });

  it("does not take a year or a minus for a list", () => {
    expect(read("2024. It was cold\n-5 degrees")).toEqual(["2024. It was cold↵-5 degrees"]);
  });
});

describe("PictureLoader", () => {
  const settle = () => new Promise((resolve) => setTimeout(resolve));

  it("fetches a few at a time, over https, and says why one is missing", async () => {
    const loader = new PictureLoader();
    let busy = 0;
    let most = 0;
    loader.setHandlers({
      onImageImport: vi.fn(async (address: string) => {
        most = Math.max(most, ++busy);
        await settle();
        busy--;
        if (address.includes("bad")) throw new Error("This website does not give the picture");
        return address.replace("https://a.com", "/files");
      }),
    });
    loader.startPaste();
    const ids = [..."12345"].map((name) => loader.add(`http://a.com/${name}`));
    const bad = loader.add("https://a.com/bad");
    const local = loader.add("file:///C:/clip.png");
    await vi.waitFor(() => expect(loader.getState(bad).status).toBe("failed"));
    expect(ids.map((id) => loader.getState(id))).toEqual([..."12345"].map((name) => ({ status: "done", src: `/files/${name}` })));
    expect(most).toBe(3);
    expect(loader.getState(bad)).toMatchObject({ reason: "This website does not give the picture", canRetry: true });
    expect(loader.getState(local)).toMatchObject({ status: "failed", canRetry: false });
    expect(loader.isKnown("/files/1")).toBe(true);
  });

  it("sends a picture that is written out in the text as a file, and lets someone choose another", async () => {
    const loader = new PictureLoader();
    const onImageUpload = vi.fn(async (file: File) => `/files/${file.name}`);
    loader.setHandlers({ onImageUpload });
    const id = loader.add(`data:image/png;base64,${btoa("png")}`);
    const other = loader.add("https://a.com/1.jpg");
    await settle();
    expect(loader.getState(id)).toEqual({ status: "done", src: "/files/picture.png" });
    expect(loader.getState(other).status).toBe("failed");
    loader.retry(other, new File(["x"], "mine.png"));
    await settle();
    expect(loader.getState(other)).toEqual({ status: "done", src: "/files/mine.png" });
  });

  it("starts at most twenty per paste", () => {
    const loader = new PictureLoader();
    loader.setHandlers({ onImageImport: () => new Promise(() => {}) });
    const ids = Array.from({ length: 22 }, (_, index) => loader.add(`https://a.com/${index}`));
    expect(ids.filter((id) => loader.getState(id).status === "failed")).toHaveLength(2);
  });
});
