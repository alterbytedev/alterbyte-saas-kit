import type { Metadata } from "next";
import { Page } from "@/components/layout/Page";
import { ButtonLink, DescriptionList } from "@/components/ui";
import { requirePageAccess } from "@/lib/server/auth";
import { Example } from "../Example";
import { FieldStates, FormattedText, PlainText } from "./WritingDemos";

export const metadata: Metadata = { title: "Writing" };

export default async function WritingPage() {
  await requirePageAccess("/dashboard/samples/writing");

  return (
    <Page title="Writing" description="Pick the field by how much people write in it.">
      <div className="rounded-lg border border-border">
        <DescriptionList
          isFramed
          items={[
            { label: "Short", value: "Input. A name, a title, a subject. One line" },
            { label: "Medium", value: "Textarea. A reason, a summary, a comment. Plain text that grows" },
            { label: "Long", value: "RichTextField. A description or notes, with headings, lists and links" },
            { label: "Full", value: "ArticleEditor. An article or help page, with pictures" },
          ]}
        />
      </div>
      <Example title="Short and medium" uses="Input, Textarea, FormField" description="The counter takes its maximum from the schema. Send more to see the message." className="">
        <PlainText />
      </Example>
      <Example title="Long" uses="RichTextField, RichText" description="Select words and use the buttons, or type - and a space for a list. What you save appears next to it." className="">
        <FormattedText />
      </Example>
      <Example title="Filled in and not editable" uses="defaultValue, disabled" className="">
        <FieldStates />
      </Example>
      <Example title="Full" uses="ArticleEditor" description="Needs the page for itself: a title, a subtitle, text and pictures, saved while you write." className="">
        <ButtonLink href="/dashboard/samples/article" variant="outline">Open the article sample</ButtonLink>
      </Example>
    </Page>
  );
}
