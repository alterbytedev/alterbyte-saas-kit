import type { HomeContent } from "@/config/home";
import { FeaturePreview } from "./FeaturePreviews";
import { Section, SectionHeading } from "./Section";

/** The main features, each with a small picture of the screen. */
export function Features({ content }: { content: HomeContent["features"] }) {
  if (content.items.length === 0) return null;
  return (
    <Section id="features">
      <SectionHeading title={content.title} description={content.text} />
      <div className="mt-10 grid gap-x-10 gap-y-12 md:grid-cols-2 lg:gap-x-16 lg:gap-y-16">
        {content.items.map(({ title, text, preview }) => (
          <div key={title} className="flex min-w-0 flex-col gap-5">
            <div>
              <h3 className="text-lg font-semibold text-balance">{title}</h3>
              <p className="mt-1.5 text-base text-pretty text-muted-foreground">{text}</p>
            </div>
            <FeaturePreview name={preview} />
          </div>
        ))}
      </div>
    </Section>
  );
}

/** The rest, as a list to scan. */
export function Included({ content }: { content: HomeContent["included"] }) {
  if (content.items.length === 0) return null;
  return (
    <Section>
      <SectionHeading title={content.title} description={content.text} />
      <dl className="mt-8 grid gap-x-16 border-t border-border md:grid-cols-2">
        {content.items.map(({ title, text }) => (
          <div key={title} className="border-b border-border py-4">
            <dt className="text-base font-medium">{title}</dt>
            <dd className="mt-0.5 text-base text-pretty text-muted-foreground">{text}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
