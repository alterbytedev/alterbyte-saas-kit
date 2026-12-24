import type { ReactNode } from "react";
import { ContentSection } from "@/components/layout/ContentSection";

/** One example on a component page, with the names of the parts it uses. */
export function Example({
  title,
  uses,
  description,
  className,
  children,
}: {
  title: string;
  uses?: string;
  description?: string;
  /** Layout of the example. A wrapping row unless set. */
  className?: string;
  children: ReactNode;
}) {
  return (
    <ContentSection
      title={title}
      description={description}
      action={uses && <code className="shrink-0 font-mono text-xs text-muted-foreground max-sm:hidden">{uses}</code>}
    >
      {/* The line keeps the width of the section, also above something small. */}
      <div className="border-t border-border pt-3">
        <div className={className ?? "flex flex-wrap items-center gap-2"}>{children}</div>
      </div>
    </ContentSection>
  );
}
