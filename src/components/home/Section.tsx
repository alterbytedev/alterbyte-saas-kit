import type { ComponentProps } from "react";
import { ButtonLink } from "@/components/ui/button-link";
import { cn } from "@/lib/utils";

/** Page width and side padding shared by the header, footer and every section. */
export function Container({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("mx-auto w-full max-w-6xl px-4 sm:px-6", className)}
      {...props}
    />
  );
}

/** Full-width homepage section. `scroll-mt` keeps anchors clear of the header. */
export function Section({ className, children, ...props }: ComponentProps<"section">) {
  return (
    <section
      className={cn("scroll-mt-14 border-b border-border", className)}
      {...props}
    >
      <Container className="py-12 sm:py-16 lg:py-20">{children}</Container>
    </section>
  );
}

interface SectionHeadingProps {
  title: string;
  description: string;
}

export function SectionHeading({ title, description }: SectionHeadingProps) {
  return (
    <div className="max-w-xl">
      <h2 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
        {title}
      </h2>
      <p className="mt-3 text-base text-pretty text-muted-foreground">
        {description}
      </p>
    </div>
  );
}

/** The two main links of the homepage, coloured for a solid `bg-primary` band. */
export function BandActions({ signupEnabled }: { signupEnabled: boolean }) {
  const solid = "bg-background text-primary hover:bg-background/90";
  return (
    <div className="mt-8 flex flex-col gap-3 sm:flex-row">
      {signupEnabled && (
        <ButtonLink href="/signup" size="lg" className={solid}>
          Create account
        </ButtonLink>
      )}
      <ButtonLink
        href="/dashboard"
        size="lg"
        variant="outline"
        className={
          signupEnabled
            ? "border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
            : solid
        }
      >
        Open dashboard
      </ButtonLink>
    </div>
  );
}
