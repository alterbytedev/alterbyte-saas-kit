import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/button-link";
import { ActionRow, Section, SectionHeading } from "./Section";

interface BenefitsProps {
  signupEnabled?: boolean;
}

export function Benefits({ signupEnabled = true }: BenefitsProps) {
  return (
    <Section id="benefits">
      <div className="rounded-2xl border border-border bg-muted/30 px-5 py-10 sm:px-8 md:px-16 md:py-20">
        <SectionHeading
          title="Deploy once, deliver everywhere."
          description="Push to your repo and deploy to Render, Vercel, or any Node host. Automatic HTTPS, previews, and zero-config setup."
        />
        <ActionRow>
          {signupEnabled && (
            <ButtonLink href="/signup" size="lg" variant="brand">
              Get started free
              <ArrowRight />
            </ButtonLink>
          )}
          <ButtonLink href="/dashboard" size="lg" variant="outline">
            View demo
          </ButtonLink>
        </ActionRow>
      </div>
    </Section>
  );
}
