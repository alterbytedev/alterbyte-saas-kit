import { ButtonLink } from "@/components/ui/button-link";
import { ActionRow, Section, SectionHeading } from "./Section";

interface CTAProps {
  signupEnabled?: boolean;
}

export function CTA({ signupEnabled = true }: CTAProps) {
  return (
    <Section>
      <SectionHeading
        title="Ready to build?"
        description="Join teams shipping faster with auth, dashboard, and CRUD out of the box."
      />
      <ActionRow>
        {signupEnabled && (
          <ButtonLink href="/signup" size="lg" variant="brand">
            Create free account
          </ButtonLink>
        )}
        <ButtonLink
          href="/login"
          size="lg"
          variant={signupEnabled ? "outline" : "default"}
        >
          Sign in
        </ButtonLink>
      </ActionRow>
    </Section>
  );
}
