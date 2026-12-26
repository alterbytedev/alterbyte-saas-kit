import type { HomeContent } from "@/config/home";
import { ItemList, Section, SectionHeading } from "./Section";

/** How a team adds its own features: the prompts in order, and what helps them. */
export function Building({ content }: { content: HomeContent["building"] }) {
  if (content.prompts.length === 0) return null;
  return (
    <Section id="building">
      <SectionHeading title={content.title} description={content.text} />
      <ol className="mt-8 grid gap-6 lg:grid-cols-3">
        {content.prompts.map(({ title, prompt }, index) => (
          <li key={title} className="flex flex-col gap-3">
            <h3 className="text-base font-medium">
              {index + 1}. {title}
            </h3>
            <p className="flex-1 rounded-lg bg-code p-4 font-mono text-sm text-code-foreground">{prompt}</p>
          </li>
        ))}
      </ol>
      <ItemList items={content.items} className="mt-10" />
    </Section>
  );
}
