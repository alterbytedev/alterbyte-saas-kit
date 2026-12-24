"use client";

import { useState } from "react";
import { PenLine } from "lucide-react";
import { Page } from "@/components/layout/Page";
import { Callout, EmptyState, Lead, RichText, SegmentedControl } from "@/components/ui";
import { ArticleEditor, type Article } from "@/components/ui/editor";
import { example } from "./example";
import { importPicture, uploadPicture } from "./pictures";

const views = [
  { value: "write", label: "Write" },
  { value: "read", label: "Preview" },
] as const;

/** What your server action does, with `richText()` in the schema. Here it only waits. */
async function pretendToSave() {
  await new Promise((resolve) => setTimeout(resolve, 600));
}

export function WriteArticle() {
  const [view, setView] = useState<"write" | "read">("write");
  const [article, setArticle] = useState<Article>(example);

  return (
    <Page
      width="narrow"
      title="Article"
      description="Select words to format them, use the + on an empty line, or paste text with pictures from a website."
      actions={<SegmentedControl label="View" value={view} onValueChange={setView} options={[...views]} />}
    >
      {/* Stays open behind the preview, because pictures may still be coming in. */}
      <div hidden={view !== "write"}>
        <ArticleEditor
          article={article}
          onSave={async (next) => {
            // First, so the preview does not wait for the save.
            setArticle(next);
            await pretendToSave();
          }}
          onImageUpload={uploadPicture}
          onImageImport={importPicture}
        />
      </div>
      {view === "read" && <ArticleText article={article} />}
      <Callout>This is a sample. What you write stays in this page until you leave it. Nothing goes to the database.</Callout>
    </Page>
  );
}

function ArticleText({ article: { title, subtitle, body } }: { article: Article }) {
  if (!title && !body) return <EmptyState icon={PenLine} title="Nothing to read yet" description="Write a title or some text first." />;
  return (
    <article className="space-y-6">
      <header className="space-y-2">
        <h2 className="text-3xl font-semibold tracking-tight text-balance">{title || "Without a title"}</h2>
        {subtitle && <Lead>{subtitle}</Lead>}
      </header>
      {body && <RichText content={body} />}
    </article>
  );
}
