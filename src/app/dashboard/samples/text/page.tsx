import type { Metadata } from "next";
import Image from "next/image";
import { PageHeader } from "@/components/layout/PageHeader";
import { CodeBlock, InlineCode, Kbd, Lead, Link, Prose, SectionNav } from "@/components/ui";
import { requirePageAccess } from "@/lib/server/auth";
import warehouse from "../cards/warehouse.svg";

export const metadata: Metadata = { title: "Text" };

const sections = [
  { id: "headings", label: "Headings" },
  { id: "paragraphs", label: "Paragraphs" },
  { id: "lists", label: "Lists" },
  { id: "quotes", label: "Quotes and pictures" },
  { id: "code", label: "Code and keys" },
  { id: "sizes", label: "Sizes and colours" },
];

const styles = [
  ["text-3xl font-semibold tracking-tight", "Article title"],
  ["text-xl font-semibold tracking-tight", "Page title"],
  ["text-[0.9375rem] font-semibold", "Dialog and card title"],
  ["text-sm font-semibold", "Section title"],
  ["text-base", "Article text"],
  ["text-sm", "App text, the default"],
  ["text-xs", "Hints and table headers"],
  ["text-sm text-muted-foreground", "Secondary text"],
  ["text-sm text-primary", "Link or current item"],
  ["text-sm text-success", "Good"],
  ["text-sm text-warning", "Needs attention"],
  ["text-sm text-destructive", "Failed"],
];

export default async function TextPage() {
  await requirePageAccess("/dashboard/samples/text");

  return (
    <div className="max-w-5xl space-y-8">
      <PageHeader
        title="Text"
        description="Long text goes inside Prose, which styles plain HTML. The list on the right follows as you read."
      />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_12rem]">
        <Prose className="[&_h2]:scroll-mt-16">
          <Lead>How we count stock, and what to do when the shelf and the screen do not agree.</Lead>

          <h2 id="headings">Headings</h2>
          <p>Use them in order, without skipping a level. Each one says what its part is about.</p>
          <h3>A smaller heading</h3>
          <p>For a part of a part. Two levels are enough for most pages.</p>

          <h2 id="paragraphs">Paragraphs</h2>
          <p>
            Count in pairs: one person <strong>counts</strong>, the other <em>writes down</em>. Send
            questions to <Link href="/dashboard/samples/tickets">the support queue</Link>. Amounts
            that changed are <mark>marked</mark>, old ones are <del>crossed out</del>.
          </p>
          <p><small>Small text is for side notes such as sources and dates.</small></p>
          <hr />

          <h2 id="lists">Lists</h2>
          <p>Numbers for steps, dots for everything else.</p>
          <ol>
            <li>Close the aisle.</li>
            <li>Count every shelf twice.</li>
            <li>Enter the result the same day.</li>
          </ol>
          <ul>
            <li>Damaged goods count as stock.</li>
            <li>Goods on their way do not.</li>
          </ul>
          <dl>
            <dt>Opening stock</dt>
            <dd>What was there when the month began.</dd>
            <dt>Difference</dt>
            <dd>The count minus what the app expected.</dd>
          </dl>

          <h2 id="quotes">Quotes and pictures</h2>
          <blockquote>
            <p>Since we count by aisle, a full count takes one morning instead of two days.</p>
            <footer>Kenji Mori, warehouse lead in Osaka</footer>
          </blockquote>
          <figure>
            <Image src={warehouse} alt="Warehouse shelves filled with boxes" />
            <figcaption>Each aisle has its own number, shown at both ends.</figcaption>
          </figure>

          <h2 id="code">Code and keys</h2>
          <p>
            Open the count with <Kbd>Ctrl</Kbd> <Kbd>K</Kbd>, or send a file to{" "}
            <InlineCode>/api/counts</InlineCode>.
          </p>
          <CodeBlock title="count.json">{`{
  "aisle": "B4",
  "counted": 128,
  "expected": 131
}`}</CodeBlock>

          <h2 id="sizes">Sizes and colours</h2>
          <dl>
            {styles.map(([className, use]) => (
              <div key={use} className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-border py-2">
                <dt><span className={className}>{use}</span></dt>
                <dd className="font-mono text-xs text-muted-foreground">{className}</dd>
              </div>
            ))}
          </dl>
        </Prose>
        <aside className="max-lg:hidden">
          <div className="sticky top-16"><SectionNav items={sections} /></div>
        </aside>
      </div>
    </div>
  );
}
