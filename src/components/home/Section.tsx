import type { ComponentProps } from "react";
import { ButtonLink } from "@/components/ui/button-link";
import type { HomeItem, HomeLink } from "@/config/home";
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
  description?: string;
}

export function SectionHeading({ title, description }: SectionHeadingProps) {
  return (
    <div className="max-w-xl">
      <h2 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
        {title}
      </h2>
      {description && (
        <p className="mt-3 text-base text-pretty text-muted-foreground">{description}</p>
      )}
    </div>
  );
}

/** Features as a list to scan, with a line above each. */
export function ItemList({ items, className }: { items: HomeItem[]; className?: string }) {
  return (
    <dl className={cn("grid gap-x-10 md:grid-cols-2", className)}>
      {items.map(({ title, text }) => (
        <div key={title} className="border-t border-border py-4">
          <dt className="text-base font-medium">{title}</dt>
          <dd className="mt-0.5 text-base text-pretty text-muted-foreground">{text}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Main links on a solid `bg-primary` band. The first is filled. */
export function BandActions({ actions, signupEnabled }: { actions: HomeLink[]; signupEnabled: boolean }) {
  const shown = actions.filter(({ href }) => signupEnabled || href !== "/signup");
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
      {shown.map(({ label, href }, index) => (
        <ButtonLink
          key={href}
          href={href}
          size="lg"
          variant="outline"
          {...(href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}
          className={
            index === 0
              ? "border-transparent bg-background text-primary hover:bg-background/90 hover:text-primary"
              : "border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
          }
        >
          {label}
        </ButtonLink>
      ))}
    </div>
  );
}
