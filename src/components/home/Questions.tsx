import type { HomeContent } from "@/config/home";
import { Section, SectionHeading } from "./Section";

export function Questions({ content }: { content: HomeContent["questions"] }) {
  if (content.items.length === 0) return null;
  return (
    <Section id="questions">
      <div className="grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-14">
        <SectionHeading title={content.title} />
        <dl className="space-y-7">
          {content.items.map(({ question, answer }) => (
            <div key={question}>
              <dt className="text-base font-medium">{question}</dt>
              <dd className="mt-1 max-w-2xl text-base text-pretty text-muted-foreground">{answer}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Section>
  );
}
