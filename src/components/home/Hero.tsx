import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/button-link";
import { InlineCode } from "@/components/ui/code";
import { siteConfig } from "@/config/site";
import { ActionRow, Container } from "./Section";

interface HeroProps {
  signupEnabled?: boolean;
}

const socialProof = [
  { label: "Production-ready", value: "Auth + CRUD" },
  { label: "Deploy in minutes", value: "Render, Vercel" },
  { label: "Enterprise-grade", value: "Better Auth, Prisma" },
];

export function Hero({ signupEnabled = true }: HeroProps) {
  return (
    <section className="border-b border-border bg-linear-to-b from-home-accent-muted to-transparent">
      <Container className="py-16 sm:py-24 md:py-32">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl lg:leading-[1.1]">
            Build faster.
            <br />
            <span className="text-home-accent">Ship smarter.</span>
          </h1>
          <p className="mt-6 text-pretty text-muted-foreground sm:text-lg md:text-xl">
            <InlineCode className="sm:text-sm">{siteConfig.name}</InlineCode> —
            Enterprise-grade SaaS boilerplate. Auth, dashboard, and CRUD out of
            the box—so you focus on your product, not your stack.
          </p>
          <ActionRow>
            {signupEnabled && (
              <ButtonLink href="/signup" size="lg" variant="brand">
                Start free trial
                <ArrowRight />
              </ButtonLink>
            )}
            <ButtonLink
              href="/dashboard"
              size="lg"
              variant={signupEnabled ? "outline" : "default"}
            >
              Go to Dashboard
            </ButtonLink>
          </ActionRow>
          <dl className="mt-12 grid gap-6 border-t border-border pt-8 sm:mt-16 sm:grid-cols-3 sm:pt-12">
            {socialProof.map((item) => (
              <div key={item.label} className="flex flex-col-reverse">
                <dt className="text-xs text-muted-foreground">{item.label}</dt>
                <dd className="text-sm font-semibold text-home-accent">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </Container>
    </section>
  );
}
