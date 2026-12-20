import { ButtonLink } from "@/components/ui/button-link";
import { Section, SectionHeading } from "./Section";

const features = [
  {
    title: "Authentication",
    description:
      "Email and password sign-in with verification and password reset. Passwords are hashed with Argon2.",
  },
  {
    title: "Roles and permissions",
    description:
      "Four built-in roles and as many custom ones as you need. Protected pages and API routes check permissions on the server.",
  },
  {
    title: "Admin console",
    description:
      "Add people, change their role, open or close public signup, and compare what each role can do.",
  },
  {
    title: "API layer",
    description:
      "Route helpers for sign-in, permission checks and rate limits, with input validated by Zod.",
  },
  {
    title: "Interface components",
    description:
      "Tables with search, filters and paging, forms, side panels and dialogs that share one set of design rules.",
  },
  {
    title: "File storage",
    description:
      "Optional uploads to Cloudflare R2 or another S3-compatible store.",
  },
  {
    title: "Testing and delivery",
    description:
      "Unit tests with Vitest, browser tests with Playwright, and deploy guides for Vercel and Render.",
  },
];

export function Features() {
  return (
    <Section id="features">
      <div className="grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-14">
        <div>
          <SectionHeading
            title="What is included"
            description="The groundwork every business application needs, already connected and tested."
          />
          <ButtonLink href="/home/userguide" variant="outline" className="mt-6">
            Read the user guide
          </ButtonLink>
        </div>
        <dl className="border-t border-border">
          {features.map(({ title, description }) => (
            <div
              key={title}
              className="grid gap-1 border-b border-border py-4 sm:grid-cols-[12rem_1fr] sm:gap-6"
            >
              <dt className="text-base font-medium">{title}</dt>
              <dd className="text-base text-pretty text-muted-foreground">
                {description}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </Section>
  );
}
