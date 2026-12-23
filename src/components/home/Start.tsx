import { ButtonLink } from "@/components/ui/button-link";
import { CodeBlock } from "@/components/ui/code";
import type { HomeContent } from "@/config/home";
import { Section, SectionHeading } from "./Section";

export function Start({ content }: { content: HomeContent["start"] }) {
  if (content.steps.length === 0) return null;
  return (
    <Section id="start" className="bg-muted">
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-16">
        <div>
          <SectionHeading title={content.title} description={content.text} />
          <ol className="mt-6 list-decimal space-y-2 pl-5 text-base marker:font-medium marker:text-primary">
            {content.steps.map((step) => (
              <li key={step} className="pl-1.5">
                {step}
              </li>
            ))}
          </ol>
          <ButtonLink
            href={content.link.href}
            variant="outline"
            className="mt-6"
            {...(content.link.href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}
          >
            {content.link.label}
          </ButtonLink>
        </div>
        <CodeBlock title={content.codeTitle} className="self-center">
          {content.code}
        </CodeBlock>
      </div>
    </Section>
  );
}
