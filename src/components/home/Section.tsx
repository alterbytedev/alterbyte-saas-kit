import type { ComponentProps, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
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
      className={cn("scroll-mt-16 border-b border-border", className)}
      {...props}
    >
      <Container className="py-14 sm:py-20 md:py-28">{children}</Container>
    </section>
  );
}

interface SectionHeadingProps {
  title: string;
  description: string;
  align?: "center" | "left";
}

export function SectionHeading({
  title,
  description,
  align = "center",
}: SectionHeadingProps) {
  return (
    <div className={cn(align === "center" && "mx-auto max-w-2xl text-center")}>
      <h2 className="text-2xl font-bold tracking-tight text-balance sm:text-3xl md:text-4xl">
        {title}
      </h2>
      <p className="mt-4 text-pretty text-muted-foreground">{description}</p>
    </div>
  );
}

export interface IconCardItem {
  icon: LucideIcon;
  title: string;
  description: string;
}

/** Responsive grid of icon cards. Pass the column classes for wider screens. */
export function IconCardGrid({
  items,
  className,
}: {
  items: IconCardItem[];
  className: string;
}) {
  return (
    <div className={cn("mt-10 grid gap-4 md:mt-16 md:gap-6", className)}>
      {items.map(({ icon: Icon, title, description }) => (
        <div
          key={title}
          className="rounded-xl border border-border bg-card p-5 transition-colors hover:border-home-accent/30 sm:p-6"
        >
          <div className="mb-4 flex size-10 items-center justify-center rounded-lg bg-home-accent-muted text-home-accent">
            <Icon className="size-5" aria-hidden="true" />
          </div>
          <h3 className="mb-2 font-semibold">{title}</h3>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      ))}
    </div>
  );
}

/** Call-to-action buttons: full width on phones, side by side from `sm`. */
export function ActionRow({ children }: { children: ReactNode }) {
  return (
    <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row sm:gap-4">
      {children}
    </div>
  );
}
