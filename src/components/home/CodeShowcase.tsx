import { Badge } from "@/components/ui/badge";
import { CodeBlock } from "@/components/ui/code";
import { Section, SectionHeading } from "./Section";

const tools = ["Prisma", "Zod", "React Hook Form"];

const tokenClass = {
  keyword: "text-code-keyword",
  type: "text-code-type",
  name: "text-code-name",
  call: "text-code-call",
} as const;

type Token = [text: string, kind: keyof typeof tokenClass];

const schemaLines: Token[][] = [
  [["model ", "keyword"], ["Project ", "type"], ["{", "keyword"]],
  [["  id ", "name"], ["String @id @default", "keyword"], ["(cuid())", "call"]],
  [["  name ", "name"], ["String", "keyword"]],
  [["  description ", "name"], ["String?", "keyword"]],
  [["  createdAt ", "name"], ["DateTime @default", "keyword"], ["(now())", "call"]],
  [["}", "keyword"]],
];

export function CodeShowcase() {
  return (
    <Section>
      <div className="grid gap-8 lg:grid-cols-2 lg:items-center lg:gap-16">
        <div>
          <SectionHeading
            title="One definition, checked everywhere"
            description="Describe your data once in Prisma, validate it with Zod, and TypeScript carries the types through to the form. Mistakes show up before release."
          />
          <div className="mt-6 flex flex-wrap gap-2">
            {tools.map((tool) => (
              <Badge key={tool} variant="outline">
                {tool}
              </Badge>
            ))}
          </div>
        </div>
        <CodeBlock title="prisma/schema.prisma">
          {schemaLines.map((line, i) => (
            <span key={i} className="block">
              {line.map(([text, kind]) => (
                <span key={text} className={tokenClass[kind]}>
                  {text}
                </span>
              ))}
            </span>
          ))}
        </CodeBlock>
      </div>
    </Section>
  );
}
