import type { Article } from "@/components/ui/editor";
import type { RichTextNode } from "@/lib/rich-text";
import warehouse from "../cards/warehouse.svg";

const text = (words: string): RichTextNode => ({ type: "text", text: words });
const bold = (words: string): RichTextNode => ({ type: "text", text: words, marks: [{ type: "bold" }] });
const paragraph = (...content: RichTextNode[]): RichTextNode => ({ type: "paragraph", content });
const heading = (words: string): RichTextNode => ({ type: "heading", attrs: { level: 2 }, content: [text(words)] });
const item = (...content: RichTextNode[]): RichTextNode => ({ type: "listItem", content: [paragraph(...content)] });

export const example: Article = {
  title: "How we moved a warehouse in one weekend",
  subtitle: "Forty trucks, eleven thousand pallets, and one list that everyone could see",
  body: {
    type: "doc",
    content: [
      paragraph(
        text("On Friday at six the last order left the old building. On Monday at seven the first one left the new one. "),
        bold("Nothing was lost, and nobody worked a night."),
        text(" This is what we did, and what we would do differently.")
      ),
      { type: "image", attrs: { src: warehouse.src as string, alt: "The new warehouse in Rotterdam" } },
      heading("Start with what stays behind"),
      paragraph(text("A third of the stock had not moved in two years. We sold it, gave it away or recycled it before the first truck came.")),
      heading("Three rules for the weekend"),
      {
        type: "orderedList",
        attrs: { start: 1 },
        content: [
          item(bold("One list."), text(" A pallet that is not on it does not move.")),
          item(bold("One person per door."), text(" They decide what goes in next.")),
          item(bold("Stop at eight."), text(" Tired people make mistakes that take a week to find.")),
        ],
      },
      { type: "blockquote", content: [paragraph(text("The plan was boring. That was the best thing about it."))] },
      heading("What we would do differently"),
      paragraph(
        text("Label the shelves earlier. We printed the labels on Saturday morning, and the printer had other plans. The company that made the shelves has "),
        { type: "text", text: "a good guide", marks: [{ type: "link", attrs: { href: "https://example.com/shelves" } }] },
        text(" that we found too late.")
      ),
    ],
  },
};
