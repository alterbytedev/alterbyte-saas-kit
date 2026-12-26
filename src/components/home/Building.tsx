import { CodeBlock } from "@/components/ui/code";
import type { HomeContent } from "@/config/home";
import { ItemList, Section, SectionHeading } from "./Section";

/** How a team adds its own features: what they type, what the AI does, and what helps them. */
export function Building({ content }: { content: HomeContent["building"] }) {
  if (content.steps.length === 0) return null;
  return (
    <Section id="building">
      <SectionHeading title={content.title} description={content.text} />
      <ol className="mt-8 grid gap-x-6 gap-y-10 lg:grid-cols-3">
        {content.steps.map(({ title, prompts, runs }, index) => (
          <li key={title} className="flex flex-col gap-3">
            <h3 className="text-base font-medium">
              {index + 1}. {title}
            </h3>
            <div className="flex-1 space-y-2 rounded-lg bg-code p-4 font-mono text-sm text-code-foreground">
              <p className="text-code-foreground/60">You type</p>
              {prompts.map((prompt) => (
                <p key={prompt}>{prompt}</p>
              ))}
            </div>
            <p className="text-base font-medium">The AI then</p>
            <ul className="list-disc space-y-1 pl-5 text-base text-muted-foreground lg:min-h-36">
              {runs.map((run) => (
                <li key={run}>{run}</li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      <p className="mt-8 text-base text-pretty">{content.shortcut.text}</p>
      <CodeBlock className="mt-3">{content.shortcut.command}</CodeBlock>
      <ItemList items={content.items} className="mt-10" />
    </Section>
  );
}
